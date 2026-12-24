import { randomUUID } from 'node:crypto';
import type { ReviewResult } from '@pr-review-map/core';
import { desc, eq, or, sql } from 'drizzle-orm';
import type { Database } from './client.ts';
import { reviews } from './schema.ts';

export type ReviewSummary = ReturnType<typeof listReviews>[number];

export function importReview(db: Database, review: ReviewResult) {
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
			source: 'skill',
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
