import { REVIEW_PROBLEMS, REVIEW_STATUSES, type ReviewResult } from '@pr-review-map/core';
import { index, integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const reviews = sqliteTable(
	'reviews',
	{
		id: text().primaryKey(),
		repo: text().notNull(),
		number: integer(),
		title: text().notNull(),
		base: text().notNull(),
		head: text().notNull(),
		source: text({ enum: ['app', 'skill', 'example'] }).notNull(),
		status: text({ enum: REVIEW_STATUSES }).notNull(),
		step: text(),
		result: text({ mode: 'json' }).$type<ReviewResult>(),
		language: text().notNull(),
		promptVersion: text('prompt_version').notNull(),
		provider: text(),
		model: text(),
		requests: integer().notNull().default(0),
		tokens: integer().notNull().default(0),
		cost: real().notNull().default(0),
		error: text({ enum: REVIEW_PROBLEMS }),
		createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
		updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull()
	},
	(table) => [index('reviews_created_at').on(table.createdAt)]
);

export const reviewState = sqliteTable('review_state', {
	reviewId: text('review_id')
		.primaryKey()
		.references(() => reviews.id, { onDelete: 'cascade' }),
	filesRead: text('files_read', { mode: 'json' }).$type<string[]>().notNull(),
	dismissed: text({ mode: 'json' }).$type<string[]>().notNull(),
	notes: text().notNull()
});
