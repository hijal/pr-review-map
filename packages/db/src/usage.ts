import {
	GEMINI,
	isFreeModel,
	isPaidOpenRouterModel,
	OPENROUTER,
	type ModelChoice,
	type Settings
} from '@pr-review-map/core';
import { and, desc, eq, gte, like, sql } from 'drizzle-orm';
import type { Database } from './client.ts';
import { aiUsage, reviews } from './schema.ts';

const MINUTE_MS = 60_000;

export type RequestUsage = { tokens: number; cost: number };

// Counts the request before it is sent, so failed ones count too. Returns the reset time when a limit is reached
export function reserveRequest(
	db: Database,
	choice: ModelChoice,
	settings: Settings,
	{ reviewId, now = new Date() }: { reviewId?: string; now?: Date } = {}
): Date | undefined {
	return db.transaction(
		(tx) => {
			const resetsAt = findReachedLimit(tx, choice, settings, now);
			if (resetsAt) {
				return resetsAt;
			}

			const key = { provider: choice.provider, model: choice.model, day: getDay(now) };
			const row = tx.select().from(aiUsage).where(matches(key)).get();
			const recent = [...(row ? keepRecent(row.recent, now) : []), now.getTime()];
			tx.insert(aiUsage)
				.values({ ...key, requests: 1, recent })
				.onConflictDoUpdate({
					target: [aiUsage.provider, aiUsage.model, aiUsage.day],
					set: { requests: sql`${aiUsage.requests} + 1`, recent }
				})
				.run();
			if (reviewId) {
				tx.update(reviews)
					.set({ requests: sql`${reviews.requests} + 1` })
					.where(eq(reviews.id, reviewId))
					.run();
			}
			return undefined;
		},
		{ behavior: 'immediate' }
	);
}

export function addUsage(
	db: Database,
	choice: ModelChoice,
	{ tokens, cost }: RequestUsage,
	{ reviewId, now = new Date() }: { reviewId?: string; now?: Date } = {}
) {
	const key = { provider: choice.provider, model: choice.model, day: getDay(now) };
	db.transaction((tx) => {
		tx.insert(aiUsage)
			.values({ ...key, tokens, cost, recent: [] })
			.onConflictDoUpdate({
				target: [aiUsage.provider, aiUsage.model, aiUsage.day],
				set: { tokens: sql`${aiUsage.tokens} + ${tokens}`, cost: sql`${aiUsage.cost} + ${cost}` }
			})
			.run();
		if (reviewId) {
			tx.update(reviews)
				.set({ tokens: sql`${reviews.tokens} + ${tokens}`, cost: sql`${reviews.cost} + ${cost}` })
				.where(eq(reviews.id, reviewId))
				.run();
		}
	});
}

export function getReviewUsage(db: Database, reviewId: string) {
	const usage = db
		.select({ requests: reviews.requests, tokens: reviews.tokens })
		.from(reviews)
		.where(eq(reviews.id, reviewId))
		.get();
	if (!usage) {
		throw new Error('The review was deleted while it was running');
	}
	return usage;
}

export function listUsageToday(db: Database, now = new Date()) {
	return db
		.select({
			provider: aiUsage.provider,
			model: aiUsage.model,
			requests: aiUsage.requests,
			tokens: aiUsage.tokens,
			cost: aiUsage.cost
		})
		.from(aiUsage)
		.where(eq(aiUsage.day, getDay(now)))
		.orderBy(desc(aiUsage.requests))
		.all()
		.map((row) => ({ ...row, cost: isCostUnknown(row) ? null : row.cost }));
}

export function getMonthlyCost(db: Pick<Database, 'select'>, now = new Date()) {
	const row = db
		.select({ cost: sql<number>`coalesce(sum(${aiUsage.cost}), 0)` })
		.from(aiUsage)
		.where(isInMonth(now))
		.get();
	return row ? row.cost : 0;
}

function findReachedLimit(
	db: Pick<Database, 'select'>,
	choice: ModelChoice,
	settings: Settings,
	now: Date
): Date | undefined {
	if (!isFreeModel(choice, settings) && getMonthlyCost(db, now) >= settings.monthlyCostLimit) {
		return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
	}

	const limits = getRequestLimits(choice, settings);
	if (!limits) {
		return undefined;
	}
	const yesterday = getDay(new Date(now.getTime() - 24 * 60 * MINUTE_MS));
	const rows = db
		.select()
		.from(aiUsage)
		.where(and(eq(aiUsage.provider, choice.provider), gte(aiUsage.day, yesterday)))
		.all()
		.filter((row) => !isPaidOpenRouterModel(row));

	const today = rows.filter((row) => row.day === getDay(now));
	if (today.reduce((sum, row) => sum + row.requests, 0) >= limits.requestsPerDay) {
		return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
	}
	const recent = rows.flatMap((row) => keepRecent(row.recent, now)).sort((a, b) => a - b);
	if (recent.length >= limits.requestsPerMinute) {
		return new Date(recent[recent.length - limits.requestsPerMinute] + MINUTE_MS);
	}
	return undefined;
}

export function getRequestLimits(choice: ModelChoice, settings: Settings) {
	if (choice.provider === OPENROUTER) {
		return isPaidOpenRouterModel(choice) ? undefined : settings.openRouter;
	}
	return settings.otherProviders.find((provider) => provider.id === choice.provider);
}

function matches({ provider, model, day }: { provider: string; model: string; day: string }) {
	return and(eq(aiUsage.provider, provider), eq(aiUsage.model, model), eq(aiUsage.day, day));
}

function keepRecent(times: number[], now: Date) {
	return times.filter((time) => time > now.getTime() - MINUTE_MS);
}

export function hasUnknownCost(db: Database, now = new Date()) {
	return db
		.select({ provider: aiUsage.provider, cost: aiUsage.cost })
		.from(aiUsage)
		.where(isInMonth(now))
		.all()
		.some(isCostUnknown);
}

// Gemini's prices are in the code and OpenRouter sends the cost, but other providers may not
function isCostUnknown({ provider, cost }: { provider: string; cost: number }) {
	return cost === 0 && provider !== GEMINI && provider !== OPENROUTER;
}

function isInMonth(date: Date) {
	return like(aiUsage.day, `${getDay(date).slice(0, 7)}-%`);
}

// UTC, because OpenRouter's daily count also resets at midnight UTC
function getDay(date: Date) {
	return date.toISOString().slice(0, 10);
}
