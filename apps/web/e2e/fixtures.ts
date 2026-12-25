import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
	DEFAULT_SETTINGS,
	ReviewResult,
	type ReviewProblem,
	type ReviewStatus
} from '@pr-review-map/core';
import {
	addReview,
	claimJob,
	deleteReview,
	finishJob,
	importReview,
	openDatabase,
	saveEstimate,
	savePrCheck,
	saveProgress,
	saveSettings
} from '@pr-review-map/db';
import { test as base, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

export const EXAMPLE_FILE = fileURLToPath(
	new URL('../../../examples/parcel-tracker.review.json', import.meta.url)
);

export const NEWEST_COMMIT = '**/newest';

export const addedReviews: string[] = [];

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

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
	addedReviews.push(id);
	return id;
}

export function setActiveModel(model: string) {
	const db = openDatabase(process.env.E2E_DATA_DIR);
	const ai = {
		provider: 'my-provider',
		model,
		baseUrl: 'https://ai.example/v1',
		keyName: 'OTHER_API_KEY',
		requestsPerMinute: 20,
		requestsPerDay: 50,
		allowPrivate: false
	};
	saveSettings(db, { ...DEFAULT_SETTINGS, providers: [ai], activeProvider: ai.provider });
	db.$client.close();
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
		provider: 'my-provider',
		model: 'old-model'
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
		isLarge: true
	});
	finishJob(db, job, { problem: 'too-large', status: 'paused' });
	db.$client.close();
	addedReviews.push(id);
	return id;
}

// All projects share one database, so a failed test must not leave anything for the next one
export function resetDatabase() {
	const db = openDatabase(process.env.E2E_DATA_DIR);
	for (const id of addedReviews.splice(0)) {
		deleteReview(db, id);
	}
	saveSettings(db, DEFAULT_SETTINGS);
	db.$client.close();
}

export function addOutdatedReview() {
	const db = openDatabase(process.env.E2E_DATA_DIR);
	const example = ReviewResult.parse(JSON.parse(readFileSync(EXAMPLE_FILE, 'utf8')));
	const { repo, number } = example.pr;
	if (number === null) {
		throw new Error('Expected a pull request number');
	}
	// Only a review with an address links to GitHub
	const url = `https://github.com/${repo}/pull/${number}`;
	const id = importReview(db, { ...example, pr: { ...example.pr, url } });
	savePrCheck(db, { repo, number, head: 'f'.repeat(40), etag: null, checkedAt: new Date() });
	db.$client.close();
	addedReviews.push(id);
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
		provider: 'my-provider',
		model: 'old-model'
	});
	addedReviews.push(id);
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

const STILL_FRAMES = 10;

// While the page moves, the sticky header can cover half a button, which then counts as too small
function waitForScrollEnd(page: Page) {
	return page.evaluate(
		(stillFrames) =>
			new Promise<void>((resolve) => {
				let lastY = window.scrollY;
				let still = 0;
				const check = () => {
					still = window.scrollY === lastY ? still + 1 : 0;
					lastY = window.scrollY;
					if (still === stillFrames) {
						resolve();
					} else {
						requestAnimationFrame(check);
					}
				};
				requestAnimationFrame(check);
			}),
		STILL_FRAMES
	);
}

export async function checkPage(page: Page) {
	await waitForScrollEnd(page);
	// Text that is still fading in has too little contrast
	await page.evaluate(() => {
		for (const animation of document.getAnimations()) {
			if (animation.effect?.getTiming().iterations !== Infinity) {
				animation.finish();
			}
		}
	});
	const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
	expect(violations.map(({ id, nodes }) => ({ id, html: nodes.map((n) => n.html) }))).toEqual([]);
	await expect(page.locator('[style]:not(#svelte-announcer)')).toHaveCount(0);

	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth
	);
	expect(overflow).toBe(0);
}

export function addReviewWithoutConnections() {
	const db = openDatabase(process.env.E2E_DATA_DIR);
	const example = ReviewResult.parse(JSON.parse(readFileSync(EXAMPLE_FILE, 'utf8')));
	const id = importReview(db, { ...example, edges: [] });
	db.$client.close();
	addedReviews.push(id);
	return id;
}
