import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { GitHubLimitError, NoAccessError } from '@pr-review-map/collect';
import { addReview, claimJob, getReview, openDatabase, type Database } from '@pr-review-map/db';
import { runMigrations } from '@pr-review-map/db/migrations';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { runJob } from './run-job.ts';

let dataDir: string;
let db: Database;
let id: string;

beforeEach(() => {
	vi.spyOn(console, 'error').mockReturnValue();
	dataDir = mkdtempSync(path.join(tmpdir(), 'worker-'));
	db = openDatabase(dataDir);
	runMigrations(db);
	id = addReview(db, { repo: 'a/b', number: 1, title: 'PR', base: '', head: '', language: 'en' });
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
