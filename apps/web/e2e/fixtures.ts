import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ReviewResult, type ReviewProblem, type ReviewStatus } from '@pr-review-map/core';
import {
	addReview,
	claimJob,
	deleteReview,
	finishJob,
	importReview,
	openDatabase,
	saveEstimate,
	savePrCheck,
	saveProgress
} from '@pr-review-map/db';
import { test as base, expect } from '@playwright/test';

export const EXAMPLE_FILE = fileURLToPath(
	new URL('../../../examples/parcel-tracker.review.json', import.meta.url)
);

export const NEWEST_COMMIT = '**/newest';

// Every test also fails when the browser reports a content security policy violation
export const test = base.extend<{ cspViolations: string[] }>({
	page: async ({ page }, use) => {
		// Tests never ask GitHub
		await page.route(NEWEST_COMMIT, (route) => route.fulfill({ json: { isOutdated: false } }));
		await use(page);
	},
	cspViolations: [
		async ({ page }, use) => {
			const violations: string[] = [];
			page.on('console', (message) => {
				if (message.text().includes('Content Security Policy')) {
					violations.push(message.text());
				}
			});
			await use(violations);
			expect(violations).toEqual([]);
		},
		{ auto: true }
	]
});

export { expect };

export function addUnfinishedReview(status: ReviewStatus, problem: ReviewProblem | null) {
	const db = openDatabase(process.env.E2E_DATA_DIR);
	const id = crypto.randomUUID();
	db.$client
		.prepare(
			`insert into reviews
				(id, repo, number, title, base, head, source, status, error, language, prompt_version, created_at, updated_at)
			values (?, 'example/unfinished', 7, 'Unfinished review', '', '', 'app', ?, ?, 'en', '1', 0, 0)`
		)
		.run(id, status, problem);
	db.$client.close();
	return id;
}

export function addStoppedReview() {
	const db = openDatabase(process.env.E2E_DATA_DIR);
	const id = addReview(db, {
		repo: 'example/large',
		number: 8,
		title: 'Large review',
		base: '',
		head: '',
		language: 'en',
		provider: 'gemini',
		model: 'gemini-4-hydrogen'
	});
	const job = claimJob(db, 'e2e');
	if (job?.review.id !== id) {
		throw new Error('Expected the new job');
	}
	saveEstimate(db, job, {
		files: 400,
		lines: 40_000,
		requests: 50,
		tokens: 500_000,
		cost: 0,
		isLarge: true
	});
	finishJob(db, job, { problem: 'too-large', status: 'paused' });
	db.$client.close();
	return id;
}

export function removeReview(id: string) {
	const db = openDatabase(process.env.E2E_DATA_DIR);
	deleteReview(db, id);
	db.$client.close();
}

export function addOutdatedReview() {
	const db = openDatabase(process.env.E2E_DATA_DIR);
	const example = ReviewResult.parse(JSON.parse(readFileSync(EXAMPLE_FILE, 'utf8')));
	const id = importReview(db, example);
	const { repo, number } = example.pr;
	if (number === null) {
		throw new Error('Expected a pull request number');
	}
	savePrCheck(db, { repo, number, head: 'f'.repeat(40), etag: null, checkedAt: new Date() });
	db.$client.close();
	return id;
}

export function startRunningReview() {
	const db = openDatabase(process.env.E2E_DATA_DIR);
	const id = addReview(db, {
		repo: 'example/running',
		number: 9,
		title: 'Running review',
		base: '',
		head: '',
		language: 'en',
		provider: 'gemini',
		model: 'gemini-4-hydrogen'
	});
	const job = claimJob(db, 'e2e');
	if (job?.review.id !== id) {
		throw new Error('Expected the new job');
	}
	return {
		id,
		read: (done: number) => saveProgress(db, job, { step: 'analyze', done, total: 5 }),
		stop: () => {
			finishJob(db, job, { problem: 'new-commit', status: 'failed' });
			db.$client.close();
		}
	};
}
