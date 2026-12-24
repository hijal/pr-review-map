import { randomUUID } from 'node:crypto';
import type {
	ReviewEstimate,
	ReviewProblem,
	ReviewProgress,
	ReviewResult
} from '@pr-review-map/core';
import { and, asc, eq, isNull, lt, lte, ne, or } from 'drizzle-orm';
import type { Database } from './client.ts';
import { jobs, reviews, reviewSteps, worker } from './schema.ts';

export const HEARTBEAT_MS = 5_000;
const LEASE_MS = 30_000;
const WORKER_TIMEOUT_MS = 15_000;
const MAX_ATTEMPTS = 3;
const WORKER_ROW = 1;

export type NewReviewDetails = Pick<
	typeof reviews.$inferInsert,
	| 'repo'
	| 'number'
	| 'title'
	| 'base'
	| 'head'
	| 'language'
	| 'provider'
	| 'model'
	| 'verifierProvider'
	| 'verifierModel'
	| 'guidanceId'
>;

export type Job = NonNullable<ReturnType<typeof claimJob>>;

export type JobOutcome =
	| { problem: ReviewProblem; status: 'failed' | 'paused' }
	// Waiting for a known reset is not a failed attempt
	| { problem: ReviewProblem; retryAt: Date; isReset?: boolean }
	| { result: ReviewResult };

export function addReview(db: Database, details: NewReviewDetails, now = new Date()) {
	const id = randomUUID();
	const dates = { createdAt: now, updatedAt: now };
	db.transaction((tx) => {
		tx.insert(reviews)
			.values({ ...details, id, source: 'app', status: 'waiting', promptVersion: '', ...dates })
			.run();
		tx.insert(jobs)
			.values({ id: randomUUID(), reviewId: id, status: 'queued', ...dates })
			.run();
	});
	return id;
}

export function claimJob(db: Database, workerId: string, now = new Date()) {
	return db.transaction(
		(tx) => {
			failWornOutJobs(tx, now);

			const next = tx
				.select({ job: jobs, review: reviews })
				.from(jobs)
				.innerJoin(reviews, eq(reviews.id, jobs.reviewId))
				.where(
					or(
						and(eq(jobs.status, 'queued'), or(isNull(reviews.retryAt), lte(reviews.retryAt, now))),
						and(eq(jobs.status, 'running'), lt(jobs.lockedUntil, now))
					)
				)
				.orderBy(asc(jobs.createdAt))
				.get();
			if (!next) {
				return undefined;
			}

			const { job, review } = next;
			const attempts = job.attempts + 1;
			tx.update(jobs)
				.set({
					status: 'running',
					attempts,
					lockedBy: workerId,
					lockedUntil: new Date(now.getTime() + LEASE_MS),
					updatedAt: now
				})
				.where(eq(jobs.id, job.id))
				.run();
			tx.update(reviews)
				.set({ status: 'running', error: null, retryAt: null, updatedAt: now })
				.where(eq(reviews.id, review.id))
				.run();
			return { id: job.id, workerId, attempts, isLastAttempt: attempts >= MAX_ATTEMPTS, review };
		},
		// Takes the write lock first, so two workers can't pick the same job
		{ behavior: 'immediate' }
	);
}

export function renewLease(db: Database, job: Job, now = new Date()) {
	const lockedUntil = new Date(now.getTime() + LEASE_MS);
	return db.update(jobs).set({ lockedUntil }).where(ownedBy(job)).run().changes > 0;
}

export function saveProgress(db: Database, job: Job, { step, done, total }: ReviewProgress) {
	db.update(reviews)
		.set({ step, stepDone: done, stepTotal: total })
		.where(eq(reviews.id, job.review.id))
		.run();
}

export function saveEstimate(db: Database, job: Job, estimate: ReviewEstimate) {
	db.update(reviews).set({ estimate }).where(eq(reviews.id, job.review.id)).run();
}

export function getStepOutput(db: Database, job: Job, name: string) {
	return db
		.select({ output: reviewSteps.output })
		.from(reviewSteps)
		.where(and(eq(reviewSteps.reviewId, job.review.id), eq(reviewSteps.name, name)))
		.get()?.output;
}

export function saveStepOutput(db: Database, job: Job, name: string, output: unknown) {
	db.insert(reviewSteps)
		.values({ reviewId: job.review.id, name, output })
		.onConflictDoUpdate({ target: [reviewSteps.reviewId, reviewSteps.name], set: { output } })
		.run();
}

export function finishJob(db: Database, job: Job, outcome: JobOutcome, lastError?: string) {
	const now = new Date();
	const retryAt = 'retryAt' in outcome ? outcome.retryAt : null;
	const isReset = 'isReset' in outcome && outcome.isReset;
	return db.transaction((tx) => {
		const { changes } = tx
			.update(jobs)
			.set({
				status: retryAt ? 'queued' : 'done',
				attempts: isReset ? job.attempts - 1 : job.attempts,
				lockedBy: null,
				lockedUntil: null,
				lastError,
				updatedAt: now
			})
			.where(ownedBy(job))
			.run();
		if (changes === 0) {
			return false;
		}
		if ('result' in outcome) {
			const { result } = outcome;
			tx.update(reviews)
				.set({ status: 'ready', result, promptVersion: result.promptVersion, updatedAt: now })
				.where(eq(reviews.id, job.review.id))
				.run();
			tx.delete(reviewSteps).where(eq(reviewSteps.reviewId, job.review.id)).run();
			return true;
		}
		tx.update(reviews)
			.set({
				status: 'status' in outcome ? outcome.status : 'paused',
				error: outcome.problem,
				retryAt,
				updatedAt: now
			})
			.where(eq(reviews.id, job.review.id))
			.run();
		return true;
	});
}

// Starts a stopped or waiting review again. Its finished steps are still saved
export function resumeReview(db: Database, id: string, now = new Date()) {
	return db.transaction((tx) => {
		const review = tx.select().from(reviews).where(eq(reviews.id, id)).get();
		if (!review || !['failed', 'paused'].includes(review.status)) {
			return false;
		}
		const { changes } = tx
			.update(jobs)
			.set({ status: 'queued', attempts: 0, updatedAt: now })
			.where(and(eq(jobs.reviewId, id), ne(jobs.status, 'running')))
			.run();
		if (changes === 0) {
			return false;
		}
		tx.update(reviews)
			.set({
				status: 'waiting',
				error: null,
				retryAt: null,
				sizeConfirmed: review.sizeConfirmed || review.error === 'too-large',
				updatedAt: now
			})
			.where(eq(reviews.id, id))
			.run();
		return true;
	});
}

// Puts the job back without counting this attempt
export function releaseJob(db: Database, job: Job) {
	db.transaction((tx) => {
		const { changes } = tx
			.update(jobs)
			.set({ status: 'queued', attempts: job.attempts - 1, lockedBy: null, lockedUntil: null })
			.where(ownedBy(job))
			.run();
		if (changes > 0) {
			tx.update(reviews).set({ status: 'waiting' }).where(eq(reviews.id, job.review.id)).run();
		}
	});
}

export function saveHeartbeat(db: Database, heartbeatAt = new Date()) {
	db.insert(worker)
		.values({ id: WORKER_ROW, heartbeatAt })
		.onConflictDoUpdate({ target: worker.id, set: { heartbeatAt } })
		.run();
}

export function isWorkerRunning(db: Database, now = new Date()) {
	const row = db.select().from(worker).where(eq(worker.id, WORKER_ROW)).get();
	return row !== undefined && now.getTime() - row.heartbeatAt.getTime() < WORKER_TIMEOUT_MS;
}

function ownedBy(job: Job) {
	return and(eq(jobs.id, job.id), eq(jobs.status, 'running'), eq(jobs.lockedBy, job.workerId));
}

// A job that crashes the worker every time must not run forever
function failWornOutJobs(tx: Pick<Database, 'select' | 'update'>, now: Date) {
	const wornOut = tx
		.select({ id: jobs.id, reviewId: jobs.reviewId, attempts: jobs.attempts })
		.from(jobs)
		.where(and(eq(jobs.status, 'running'), lt(jobs.lockedUntil, now)))
		.all()
		.filter((job) => job.attempts >= MAX_ATTEMPTS);
	for (const job of wornOut) {
		tx.update(jobs)
			.set({ status: 'done', lastError: 'The worker stopped every time', updatedAt: now })
			.where(eq(jobs.id, job.id))
			.run();
		tx.update(reviews)
			.set({ status: 'failed', error: 'unexpected', updatedAt: now })
			.where(eq(reviews.id, job.reviewId))
			.run();
	}
}
