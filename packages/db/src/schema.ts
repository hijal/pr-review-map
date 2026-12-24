import {
	REVIEW_PROBLEMS,
	REVIEW_STATUSES,
	REVIEW_STEPS,
	type ReviewEstimate,
	type ReviewResult
} from '@pr-review-map/core';
import { index, integer, primaryKey, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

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
		step: text({ enum: REVIEW_STEPS }),
		stepDone: integer('step_done').notNull().default(0),
		stepTotal: integer('step_total').notNull().default(0),
		result: text({ mode: 'json' }).$type<ReviewResult>(),
		language: text().notNull(),
		promptVersion: text('prompt_version').notNull(),
		provider: text(),
		model: text(),
		verifierProvider: text('verifier_provider'),
		verifierModel: text('verifier_model'),
		// Git's id of the base branch's REVIEW.md, empty when there is none
		guidanceId: text('guidance_id'),
		requests: integer().notNull().default(0),
		tokens: integer().notNull().default(0),
		cost: real().notNull().default(0),
		estimate: text({ mode: 'json' }).$type<ReviewEstimate>(),
		sizeConfirmed: integer('size_confirmed', { mode: 'boolean' }).notNull().default(false),
		error: text({ enum: REVIEW_PROBLEMS }),
		retryAt: integer('retry_at', { mode: 'timestamp_ms' }),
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

export const jobs = sqliteTable('jobs', {
	id: text().primaryKey(),
	reviewId: text('review_id')
		.notNull()
		.references(() => reviews.id, { onDelete: 'cascade' }),
	status: text({ enum: ['queued', 'running', 'done'] }).notNull(),
	attempts: integer().notNull().default(0),
	lockedBy: text('locked_by'),
	lockedUntil: integer('locked_until', { mode: 'timestamp_ms' }),
	lastError: text('last_error'),
	createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
	updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull()
});

export const worker = sqliteTable('worker', {
	id: integer().primaryKey(),
	heartbeatAt: integer('heartbeat_at', { mode: 'timestamp_ms' }).notNull()
});

export const reviewSteps = sqliteTable(
	'review_steps',
	{
		reviewId: text('review_id')
			.notNull()
			.references(() => reviews.id, { onDelete: 'cascade' }),
		name: text().notNull(),
		output: text({ mode: 'json' }).$type<unknown>().notNull()
	},
	(table) => [primaryKey({ columns: [table.reviewId, table.name] })]
);

// The newest commit of a pull request, so GitHub isn't asked every time a review is opened
export const prChecks = sqliteTable(
	'pr_checks',
	{
		repo: text().notNull(),
		number: integer().notNull(),
		head: text().notNull(),
		etag: text(),
		checkedAt: integer('checked_at', { mode: 'timestamp_ms' }).notNull()
	},
	(table) => [primaryKey({ columns: [table.repo, table.number] })]
);

export const settings = sqliteTable('settings', {
	key: text().primaryKey(),
	value: text({ mode: 'json' }).$type<unknown>().notNull()
});

export const aiUsage = sqliteTable(
	'ai_usage',
	{
		provider: text().notNull(),
		model: text().notNull(),
		day: text().notNull(),
		requests: integer().notNull().default(0),
		tokens: integer().notNull().default(0),
		cost: real().notNull().default(0),
		// Times of the last minute's requests, for the limit per minute
		recent: text({ mode: 'json' }).$type<number[]>().notNull()
	},
	(table) => [primaryKey({ columns: [table.provider, table.model, table.day] })]
);
