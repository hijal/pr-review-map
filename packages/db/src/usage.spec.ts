import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DEFAULT_SETTINGS } from '@pr-review-map/core';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { openDatabase, type Database } from './client.ts';
import { runMigrations } from './migrations.ts';
import {
	addUsage,
	getMonthlyCost,
	hasUnknownCost,
	listUsageToday,
	reserveRequest
} from './usage.ts';

const start = new Date('2026-01-31T12:00:00Z');
const after = (seconds: number) => new Date(start.getTime() + seconds * 1000);

const free = { provider: 'openrouter', model: 'maker/one:free' };
const gemini = { provider: 'gemini', model: 'gemini-4-hydrogen' };
const settings = {
	...DEFAULT_SETTINGS,
	openRouter: { allowPaid: true, requestsPerMinute: 2, requestsPerDay: 3 }
};

let dataDir: string;
let db: Database;

beforeEach(() => {
	dataDir = mkdtempSync(path.join(tmpdir(), 'pr-review-map-'));
	db = openDatabase(dataDir);
	runMigrations(db);
});

afterEach(() => {
	db.$client.close();
	rmSync(dataDir, { recursive: true });
});

it('waits for the limit per minute, shared by all free models', () => {
	const other = { ...free, model: 'maker/two:free' };
	expect(reserveRequest(db, free, settings, { now: start })).toBeUndefined();
	expect(reserveRequest(db, other, settings, { now: after(10) })).toBeUndefined();
	expect(reserveRequest(db, free, settings, { now: after(20) })).toEqual(after(60));
	expect(reserveRequest(db, free, settings, { now: after(61) })).toBeUndefined();
});

it('waits for midnight UTC after the last request of the day, also after a restart', () => {
	for (const minute of [0, 1, 2]) {
		reserveRequest(db, free, settings, { now: after(minute * 61) });
	}
	const reopened = openDatabase(dataDir);
	expect(reserveRequest(reopened, free, settings, { now: after(600) })).toEqual(
		new Date('2026-02-01T00:00:00Z')
	);
	reopened.$client.close();
	expect(reserveRequest(db, { ...free, model: 'maker/paid' }, settings, { now: after(600) })).toBe(
		undefined
	);
});

it('stops paid use at the monthly cost limit, but not free use', () => {
	const paid = { ...settings, geminiIsPaid: true };
	addUsage(db, gemini, { tokens: 1000, cost: 8 }, { now: start });
	expect(getMonthlyCost(db, start)).toBe(8);
	expect(reserveRequest(db, gemini, paid, { now: start })).toEqual(new Date('2026-02-01T00:00Z'));
	expect(reserveRequest(db, free, paid, { now: start })).toBeUndefined();
	expect(getMonthlyCost(db, new Date('2026-02-01T00:00Z'))).toBe(0);
});

it('adds up the day', () => {
	reserveRequest(db, gemini, settings, { now: start });
	addUsage(db, gemini, { tokens: 10, cost: 0.5 }, { now: start });
	reserveRequest(db, gemini, settings, { now: after(1) });
	expect(listUsageToday(db, start)).toEqual([{ ...gemini, requests: 2, tokens: 10, cost: 0.5 }]);
});

it('does not call an unknown cost zero', () => {
	const other = { provider: 'my-provider', model: 'some-model' };
	addUsage(db, free, { tokens: 10, cost: 0 }, { now: start });
	expect(listUsageToday(db, start)).toMatchObject([{ ...free, cost: 0 }]);
	expect(hasUnknownCost(db, start)).toBe(false);

	addUsage(db, other, { tokens: 10, cost: 0 }, { now: after(86_400) });
	expect(listUsageToday(db, after(86_400))).toMatchObject([{ ...other, cost: null }]);
	expect(hasUnknownCost(db, after(86_400))).toBe(true);
});
