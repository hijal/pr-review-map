import { randomUUID } from 'node:crypto';
import type { ReviewResult, ReviewState, ReviewStatePatch } from '@pr-review-map/core';
import { and, desc, eq, inArray, lt, ne, or, sql } from 'drizzle-orm';
import type { Database } from './client.ts';
import type { NewReviewDetails } from './jobs.ts';
import { reviews, reviewState } from './schema.ts';

export type ReviewSummary = ReturnType<typeof listReviews>[number];

export function importReview(
	db: Database,
	review: ReviewResult,
	source: 'skill' | 'example' = 'skill'
) {
	const id = randomUUID();
	const now = new Date();
	db.insert(reviews)
		.values({
			id,
			repo: review.pr.repo,
			number: review.pr.number,
			title: review.pr.title,
			base: review.pr.base,
			head: review.pr.head,
			source,
			status: 'ready',
			result: review,
			language: review.language,
			promptVersion: review.promptVersion,
			createdAt: now,
			updatedAt: now
		})
		.run();
	return id;
}

export function listReviews(
	db: Database,
	{ search = '', limit = -1 }: { search?: string; limit?: number } = {}
) {
	const contains = (column: typeof reviews.title | typeof reviews.repo | typeof reviews.number) =>
		sql`instr(lower(${column}), lower(${search})) > 0`;

	const rows = db
		.select({
			id: reviews.id,
			repo: reviews.repo,
			number: reviews.number,
			title: reviews.title,
			source: reviews.source,
			status: reviews.status,
			createdAt: reviews.createdAt,
			decision: sql<
				ReviewResult['verdict']['decision'] | null
			>`json_extract(${reviews.result}, '$.verdict.decision')`,
			totalFindings: sql<number | null>`json_array_length(${reviews.result}, '$.findings')`,
			dismissedCount: sql<number>`coalesce(json_array_length(${reviewState.dismissed}), 0)`,
			totalFiles: sql<number | null>`json_array_length(${reviews.result}, '$.files')`,
			filesRead: sql<number>`coalesce(json_array_length(${reviewState.filesRead}), 0)`
		})
		.from(reviews)
		.leftJoin(reviewState, eq(reviewState.reviewId, reviews.id))
		.where(
			search
				? or(contains(reviews.title), contains(reviews.repo), contains(reviews.number))
				: undefined
		)
		.orderBy(desc(reviews.createdAt))
		.limit(limit)
		.all();

	return rows.map(({ totalFindings, dismissedCount, totalFiles, filesRead, ...summary }) => ({
		...summary,
		openFindings: totalFindings === null ? null : Math.max(0, totalFindings - dismissedCount),
		filesRead: totalFiles === null ? null : filesRead,
		totalFiles
	}));
}

export function deleteReview(db: Database, id: string) {
	return db.delete(reviews).where(eq(reviews.id, id)).run().changes > 0;
}

export function deleteOldReviews(db: Database, days: number, now = new Date()) {
	const oldest = new Date(now.getTime() - days * 24 * 60 * 60_000);
	return db
		.delete(reviews)
		.where(
			and(
				lt(reviews.createdAt, oldest),
				ne(reviews.source, 'example'),
				inArray(reviews.status, ['ready', 'failed'])
			)
		)
		.run().changes;
}

export function findExampleId(db: Database) {
	return db.select({ id: reviews.id }).from(reviews).where(eq(reviews.source, 'example')).get()?.id;
}

export function getReview(db: Pick<Database, 'select'>, id: string) {
	const row = db
		.select({ review: reviews, state: reviewState })
		.from(reviews)
		.leftJoin(reviewState, eq(reviewState.reviewId, reviews.id))
		.where(eq(reviews.id, id))
		.get();
	if (!row) {
		return undefined;
	}

	const state: ReviewState = {
		filesRead: row.state?.filesRead ?? [],
		dismissed: row.state?.dismissed ?? [],
		notes: row.state?.notes ?? ''
	};
	const { repo, number, title, head, source, status, step, stepDone, stepTotal } = row.review;
	const { error, retryAt, estimate, provider, model, result, createdAt } = row.review;
	return {
		repo,
		number,
		title,
		head,
		source,
		status,
		step,
		stepDone,
		stepTotal,
		error,
		retryAt,
		estimate,
		provider,
		model,
		result,
		createdAt,
		state
	};
}

// A finished review of exactly the same change, made in the same way
export function findSameReview(
	db: Database,
	details: Required<Omit<NewReviewDetails, 'title'>>,
	promptVersion: string
) {
	const { repo, number, base, head, language, provider, model } = details;
	const { verifierProvider, verifierModel, guidanceId } = details;
	return db
		.select({ id: reviews.id })
		.from(reviews)
		.where(
			and(
				eq(reviews.source, 'app'),
				eq(reviews.status, 'ready'),
				eq(reviews.promptVersion, promptVersion),
				eq(reviews.repo, repo),
				sql`${reviews.number} is ${number}`,
				eq(reviews.base, base),
				eq(reviews.head, head),
				eq(reviews.language, language),
				sql`${reviews.provider} is ${provider}`,
				sql`${reviews.model} is ${model}`,
				sql`${reviews.verifierProvider} is ${verifierProvider}`,
				sql`${reviews.verifierModel} is ${verifierModel}`,
				sql`${reviews.guidanceId} is ${guidanceId}`
			)
		)
		.orderBy(desc(reviews.createdAt))
		.get()?.id;
}

export function updateReviewState(
	db: Database,
	id: string,
	patch: ReviewStatePatch
): 'updated' | 'not-found' | 'unknown-item' {
	return db.transaction((tx) => {
		const review = getReview(tx, id);
		if (!review?.result) {
			return 'not-found';
		}

		const { filesRead = {}, dismissed = {} } = patch;
		const paths = new Set(review.result.files.map((file) => file.path));
		const findingIds = new Set(review.result.findings.map((finding) => finding.id));
		if (
			Object.keys(filesRead).some((path) => !paths.has(path)) ||
			Object.keys(dismissed).some((findingId) => !findingIds.has(findingId))
		) {
			return 'unknown-item';
		}

		const state: ReviewState = {
			filesRead: applyTicks(review.state.filesRead, filesRead),
			dismissed: applyTicks(review.state.dismissed, dismissed),
			notes: patch.notes ?? review.state.notes
		};
		tx.insert(reviewState)
			.values({ reviewId: id, ...state })
			.onConflictDoUpdate({ target: reviewState.reviewId, set: state })
			.run();
		return 'updated';
	});
}

function applyTicks(current: string[], changes: Record<string, boolean>) {
	const kept = current.filter((item) => !Object.hasOwn(changes, item));
	const added = Object.keys(changes).filter((item) => changes[item]);
	return [...kept, ...added];
}
