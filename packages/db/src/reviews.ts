import { randomUUID } from 'node:crypto';
import type { ReviewResult, ReviewState, ReviewStatePatch } from '@pr-review-map/core';
import { and, desc, eq, inArray, lt, ne, or, sql } from 'drizzle-orm';
import type { Database } from './client.ts';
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

	return db
		.select({
			id: reviews.id,
			repo: reviews.repo,
			number: reviews.number,
			title: reviews.title,
			source: reviews.source,
			status: reviews.status,
			createdAt: reviews.createdAt
		})
		.from(reviews)
		.where(
			search
				? or(contains(reviews.title), contains(reviews.repo), contains(reviews.number))
				: undefined
		)
		.orderBy(desc(reviews.createdAt))
		.limit(limit)
		.all();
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
	const { repo, number, title, status, error, retryAt, estimate, provider, model, result } =
		row.review;
	return {
		repo,
		number,
		title,
		status,
		error,
		retryAt,
		estimate,
		provider,
		model,
		result,
		state
	};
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
	const kept = current.filter((item) => !(item in changes));
	const added = Object.keys(changes).filter((item) => changes[item]);
	return [...kept, ...added];
}
