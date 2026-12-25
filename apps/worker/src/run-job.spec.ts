import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
	GitHubLimitError,
	MissingCommitError,
	NoAccessError,
	UnreachableError
} from '@pr-review-map/collect';
import {
	addReview,
	claimJob,
	deleteReview,
	getReview,
	openDatabase,
	type Database
} from '@pr-review-map/db';
import { runMigrations } from '@pr-review-map/db/migrations';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { reserveForJob, review, runJob } from './run-job.ts';
import { ModelError } from '@pr-review-map/review';
import { DEFAULT_SETTINGS } from '@pr-review-map/core';

let dataDir: string;
let db: Database;
let id: string;

beforeEach(() => {
	vi.spyOn(console, 'error').mockReturnValue();
	dataDir = mkdtempSync(path.join(tmpdir(), 'worker-'));
	db = openDatabase(dataDir);
	runMigrations(db);
	id = addReview(db, {
		repo: 'a/b',
		number: 1,
		title: 'PR',
		base: '',
		head: '',
		language: 'en',
		provider: 'gemini',
		model: 'm'
	});
});

afterEach(() => {
	db.$client.close();
	rmSync(dataDir, { recursive: true });
});

async function runWithError(error: Error) {
	const job = claimJob(db, 'worker');
	if (!job) {
		throw new Error('Expected a job');
	}
	await runJob(db, job, () => Promise.reject(error));
	return getReview(db, id);
}

it('stops when the repository cannot be read', async () => {
	expect(await runWithError(new NoAccessError())).toMatchObject({
		status: 'failed',
		error: 'no-access',
		retryAt: null
	});
});

it('stops when the commit was replaced', async () => {
	expect(await runWithError(new MissingCommitError())).toMatchObject({
		status: 'failed',
		error: 'new-commit',
		retryAt: null
	});
});

it('waits for the GitHub limit to reset', async () => {
	const resetsAt = new Date('2030-01-01T00:00:00Z');
	expect(await runWithError(new GitHubLimitError(resetsAt))).toMatchObject({
		status: 'paused',
		error: 'github-limit',
		retryAt: resetsAt
	});
});

it('tries again after an unexpected error, without saving secrets', async () => {
	const review = await runWithError(new Error("password = 'hunter2!'"));
	expect(review).toMatchObject({ status: 'paused', error: 'unexpected' });
	expect(review?.retryAt).toBeInstanceOf(Date);
	expect(db.$client.prepare('select last_error from jobs').get()).toEqual({
		last_error: "password = '[hidden]'"
	});
});

it('says when GitHub cannot be reached', async () => {
	const review = await runWithError(new UnreachableError());
	expect(review).toMatchObject({ status: 'paused', error: 'no-connection' });
	expect(review?.retryAt).toBeInstanceOf(Date);
});

it('tries a busy model a few times, then stops', async () => {
	const busy = new ModelError('model-busy', 'busy', { retryAt: new Date(0) });
	expect(await runWithError(busy)).toMatchObject({ status: 'paused', error: 'model-busy' });
	await runWithError(busy);
	expect(await runWithError(busy)).toMatchObject({
		status: 'failed',
		error: 'model-busy',
		retryAt: null
	});
});

it('asks before a review goes over its limits', async () => {
	expect(await runWithError(new ModelError('too-large', 'large'))).toMatchObject({
		status: 'paused',
		error: 'too-large',
		retryAt: null
	});
});

it('says when the key is missing', async () => {
	vi.stubEnv('GEMINI_API_KEY', '');
	const job = claimJob(db, 'worker');
	if (!job) {
		throw new Error('Expected a job');
	}
	await runJob(db, job, () => review(db, job, dataDir));
	expect(getReview(db, id)).toMatchObject({ status: 'failed', error: 'ai-not-set-up' });
	vi.unstubAllEnvs();
});

it('sends no AI request for a review it no longer has', () => {
	const job = claimJob(db, 'worker');
	if (!job) {
		throw new Error('Expected a job');
	}
	const reserve = () =>
		reserveForJob(db, job, { provider: 'gemini', model: 'm' }, DEFAULT_SETTINGS);
	expect(reserve()).toBeUndefined();

	claimJob(db, 'other worker', new Date(Date.now() + 60_000));
	expect(reserve).toThrow('taken over');
	deleteReview(db, id);
	expect(reserve).toThrow('deleted');
});
