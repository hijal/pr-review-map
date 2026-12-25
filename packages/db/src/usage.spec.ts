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

const ai = {
	provider: 'my-provider',
	model: 'model-one',
	baseUrl: 'https://ai.example/v1',
	keyName: 'OTHER_API_KEY',
	requestsPerMinute: 2,
	requestsPerDay: 3,
	allowPrivate: false
};
const choice = { provider: ai.provider, model: ai.model };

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

it('waits for the limit per minute, shared by all models of the provider', () => {
	const other = { ...ai, model: 'model-two' };
	expect(reserveRequest(db, ai, DEFAULT_SETTINGS, { now: start })).toBeUndefined();
	expect(reserveRequest(db, other, DEFAULT_SETTINGS, { now: after(10) })).toBeUndefined();
	expect(reserveRequest(db, ai, DEFAULT_SETTINGS, { now: after(20) })).toEqual(after(60));
	expect(reserveRequest(db, ai, DEFAULT_SETTINGS, { now: after(61) })).toBeUndefined();
});

it('waits for midnight UTC after the last request of the day, also after a restart', () => {
	for (const minute of [0, 1, 2]) {
		reserveRequest(db, ai, DEFAULT_SETTINGS, { now: after(minute * 61) });
	}
	const reopened = openDatabase(dataDir);
	expect(reserveRequest(reopened, ai, DEFAULT_SETTINGS, { now: after(600) })).toEqual(
		new Date('2026-02-01T00:00:00Z')
	);
	reopened.$client.close();
});

it('stops at the monthly cost limit', () => {
	const noCost = { monthlyCostLimit: 0 };
	expect(reserveRequest(db, ai, noCost, { now: start })).toBeUndefined();
	addUsage(db, choice, { tokens: 1000, cost: 8 }, { now: start });
	expect(getMonthlyCost(db, start)).toBe(8);
	expect(reserveRequest(db, ai, DEFAULT_SETTINGS, { now: after(1) })).toEqual(
		new Date('2026-02-01T00:00Z')
	);
	expect(getMonthlyCost(db, new Date('2026-02-01T00:00Z'))).toBe(0);
});

it('adds up the day', () => {
	reserveRequest(db, ai, DEFAULT_SETTINGS, { now: start });
	addUsage(db, choice, { tokens: 10, cost: 0.5 }, { now: start });
	reserveRequest(db, ai, DEFAULT_SETTINGS, { now: after(1) });
	expect(listUsageToday(db, start)).toEqual([{ ...choice, requests: 2, tokens: 10, cost: 0.5 }]);
	expect(hasUnknownCost(db, start)).toBe(false);
});

it('does not call an unknown cost zero', () => {
	addUsage(db, choice, { tokens: 10, cost: 0 }, { now: start });
	expect(listUsageToday(db, start)).toMatchObject([{ ...choice, cost: null }]);
	expect(hasUnknownCost(db, start)).toBe(true);
});
