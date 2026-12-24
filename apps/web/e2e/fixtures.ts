import { fileURLToPath } from 'node:url';
import type { ReviewProblem, ReviewStatus } from '@pr-review-map/core';
import {
	addReview,
	claimJob,
	deleteReview,
	finishJob,
	openDatabase,
	saveEstimate
} from '@pr-review-map/db';
import { test as base, expect } from '@playwright/test';

export const EXAMPLE_FILE = fileURLToPath(
	new URL('../../../examples/parcel-tracker.review.json', import.meta.url)
);

// Every test also fails when the browser reports a content security policy violation
export const test = base.extend<{ cspViolations: string[] }>({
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
