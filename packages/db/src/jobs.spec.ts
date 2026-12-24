import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ReviewResult } from '@pr-review-map/core';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { openDatabase, type Database } from './client.ts';
import {
	addReview,
	claimJob,
	finishJob,
	isWorkerRunning,
	releaseJob,
	renewLease,
	resumeReview,
	getStepOutput,
	saveHeartbeat,
	saveStepOutput,
	type Job
} from './jobs.ts';
import { runMigrations } from './migrations.ts';
import { deleteOldReviews, findSameReview, getReview, importReview } from './reviews.ts';
import { getPrCheck, savePrCheck } from './pr-checks.ts';

const start = new Date('2026-01-01T00:00:00Z');
const after = (seconds: number) => new Date(start.getTime() + seconds * 1000);

let dataDir: string;
let db: Database;
let id: string;

beforeEach(() => {
	dataDir = mkdtempSync(path.join(tmpdir(), 'pr-review-map-'));
	db = openDatabase(dataDir);
	runMigrations(db);
	const details = {
		repo: 'a/b',
		number: 1,
		title: 'PR',
		base: '',
		head: '',
		language: 'en',
		provider: 'gemini',
		model: 'm'
	};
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

it('counts waiting for a busy model as an attempt, but not waiting for a reset', () => {
	const wait = { problem: 'limit-reached', retryAt: start } as const;
	for (let time = 0; time < 5; time++) {
		finishJob(db, claim('one', start), { ...wait, isReset: true });
	}
	expect(claim('one', start).attempts).toBe(1);
	finishJob(db, claim('one', after(60)), { problem: 'model-busy', retryAt: start });
	expect(claim('one', start).attempts).toBe(3);
});

it('continues a stopped review with its finished steps', () => {
	const job = claim('one', start);
	saveStepOutput(db, job, 'group', { answer: 1 });
	expect(resumeReview(db, id, start)).toBe(false);

	finishJob(db, job, { problem: 'too-large', status: 'paused' });
	expect(resumeReview(db, id, start)).toBe(true);
	const resumed = claim('one', start);
	expect(resumed.attempts).toBe(1);
	expect(resumed.review.sizeConfirmed).toBe(true);
	expect(getStepOutput(db, resumed, 'group')).toEqual({ answer: 1 });
});

it('continues a waiting review early, for example after a limit was raised', () => {
	const retryAt = after(1000);
	finishJob(db, claim('one', start), { problem: 'limit-reached', retryAt, isReset: true });
	expect(claimJob(db, 'one', start)).toBeUndefined();
	expect(resumeReview(db, id, start)).toBe(true);
	expect(claim('one', start).review.id).toBe(id);
});

it('deletes only old reviews that have ended', () => {
	const later = after(10 * 24 * 60 * 60);
	expect(deleteOldReviews(db, 7, later)).toBe(0);
	finishJob(db, claim('one', start), { problem: 'no-access', status: 'failed' });
	expect(deleteOldReviews(db, 30, later)).toBe(0);
	expect(deleteOldReviews(db, 7, later)).toBe(1);
});

it('finds a finished review of the same change only', () => {
	const result = ReviewResult.parse(
		JSON.parse(
			readFileSync(new URL('../../../examples/parcel-tracker.review.json', import.meta.url), 'utf8')
		)
	);
	const details = {
		repo: 'a/b',
		number: 2,
		base: 'base',
		head: 'head',
		language: 'en',
		provider: 'gemini',
		model: 'm',
		verifierProvider: 'gemini',
		verifierModel: 'm',
		guidanceId: ''
	};
	finishJob(db, claim('one', start), { problem: 'no-access', status: 'failed' });
	importReview(db, result);
	const same = addReview(db, { ...details, title: 'PR' }, start);
	expect(findSameReview(db, details, result.promptVersion)).toBeUndefined();

	finishJob(db, claim('one', start), { result });
	expect(findSameReview(db, details, result.promptVersion)).toBe(same);
	expect(findSameReview(db, details, 'other')).toBeUndefined();
	for (const change of [{ head: 'new' }, { guidanceId: 'x' }, { verifierModel: 'n' }]) {
		expect(findSameReview(db, { ...details, ...change }, result.promptVersion)).toBeUndefined();
	}
});

it('keeps only the last check for new commits', () => {
	const check = { repo: 'a/b', number: 1, head: 'old', etag: null, checkedAt: start };
	savePrCheck(db, check);
	savePrCheck(db, { ...check, head: 'new', etag: 'e', checkedAt: after(1) });
	expect(getPrCheck(db, 'a/b', 1)).toEqual({
		...check,
		head: 'new',
		etag: 'e',
		checkedAt: after(1)
	});
	expect(getPrCheck(db, 'a/b', 2)).toBeUndefined();
});
