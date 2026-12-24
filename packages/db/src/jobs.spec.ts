import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { openDatabase, type Database } from './client.ts';
import {
	addReview,
	claimJob,
	finishJob,
	isWorkerRunning,
	releaseJob,
	renewLease,
	saveHeartbeat,
	type Job
} from './jobs.ts';
import { runMigrations } from './migrations.ts';
import { getReview } from './reviews.ts';

const start = new Date('2026-01-01T00:00:00Z');
const after = (seconds: number) => new Date(start.getTime() + seconds * 1000);

let dataDir: string;
let db: Database;
let id: string;

beforeEach(() => {
	dataDir = mkdtempSync(path.join(tmpdir(), 'pr-review-map-'));
	db = openDatabase(dataDir);
	runMigrations(db);
	const details = { repo: 'a/b', number: 1, title: 'PR', base: '', head: '', language: 'en' };
	id = addReview(db, details, start);
});

afterEach(() => {
	db.$client.close();
	rmSync(dataDir, { recursive: true });
});

function claim(workerId: string, now: Date): Job {
	const job = claimJob(db, workerId, now);
	if (!job) {
		throw new Error('Expected a job');
	}
	return job;
}

it('gives a job to one worker only', () => {
	const other = openDatabase(dataDir);
	expect(claimJob(db, 'one', start)?.review.id).toBe(id);
	expect(claimJob(other, 'two', start)).toBeUndefined();
	other.$client.close();
});

it('gives the job to another worker when the lease runs out', () => {
	const lost = claim('one', start);
	expect(renewLease(db, lost, after(20))).toBe(true);
	expect(claimJob(db, 'two', after(40))).toBeUndefined();
	expect(claim('two', after(60)).attempts).toBe(2);

	expect(renewLease(db, lost, after(61))).toBe(false);
	expect(finishJob(db, lost, { problem: 'no-access', status: 'failed' })).toBe(false);
	expect(getReview(db, id)?.status).toBe('running');
});

it('gives up on a job that stops the worker every time', () => {
	for (const attempt of [0, 1, 2]) {
		claim('one', after(attempt * 60));
	}
	expect(claimJob(db, 'one', after(180))).toBeUndefined();
	expect(getReview(db, id)).toMatchObject({ status: 'failed', error: 'unexpected' });
});

it('waits until the retry time', () => {
	finishJob(db, claim('one', start), { problem: 'github-limit', retryAt: after(600) });
	expect(getReview(db, id)).toMatchObject({ status: 'paused', retryAt: after(600) });
	expect(claimJob(db, 'one', after(599))).toBeUndefined();
	expect(claim('one', after(600)).review.id).toBe(id);
});

it('puts a job back when the worker is stopped', () => {
	releaseJob(db, claim('one', start));
	expect(getReview(db, id)?.status).toBe('waiting');
	expect(claim('two', after(1)).attempts).toBe(1);
});

it('knows when the worker has stopped', () => {
	expect(isWorkerRunning(db, start)).toBe(false);
	saveHeartbeat(db, start);
	expect(isWorkerRunning(db, after(5))).toBe(true);
	expect(isWorkerRunning(db, after(20))).toBe(false);
});
