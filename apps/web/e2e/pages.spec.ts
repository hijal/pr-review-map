import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { addUnfinishedReview, expect, test } from './fixtures.ts';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function checkPage(page: Page) {
	const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
	expect(violations.map(({ id, nodes }) => ({ id, html: nodes.map((n) => n.html) }))).toEqual([]);
	await expect(page.locator('[style]:not(#svelte-announcer)')).toHaveCount(0);

	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth
	);
	expect(overflow).toBe(0);
}

test('home, list and import pages', async ({ page }) => {
	for (const path of ['/', '/reviews', '/import']) {
		await page.goto(path);
		await checkPage(page);
	}
});

test('import error', async ({ page }) => {
	await page.goto('/import');
	await page
		.getByLabel('Review file')
		.setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{') });
	await page.getByRole('button', { name: 'Import' }).click();
	await expect(page.getByRole('alert')).toContainText('This file is not valid JSON.');
	await checkPage(page);
});

test('full review with a box and a file open', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('button', { name: 'Open the example review' }).click();
	await page.getByRole('button', { name: 'Save photo High risk' }).click();
	await page.getByRole('button', { name: 'Show src/uploads/save-photo.ts:23 in' }).click();
	await expect(page.getByRole('heading', { name: 'Checked, nothing found' })).toBeVisible();
	await checkPage(page);
});

test('missing page', async ({ page }) => {
	await page.goto('/reviews/nope');
	await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
	await checkPage(page);
});

const unfinished = [
	['waiting', null, 'Waiting to start'],
	['running', null, 'Review in progress'],
	['paused', 'too-large', 'This pull request is very large'],
	['paused', 'model-busy', 'The AI model is busy'],
	['paused', 'limit-reached', 'Your AI limit is reached'],
	['paused', 'github-limit', "GitHub's request limit is reached"],
	['paused', 'ai-not-set-up', 'The pull request was read, but there is no AI yet'],
	['failed', 'no-access', "This computer can't read the pull request"],
	['failed', 'free-use-ended', 'Free use of this model has ended'],
	['failed', 'unexpected', 'The review failed']
] as const;

for (const [status, problem, title] of unfinished) {
	test(`unfinished review: ${problem ?? status}`, async ({ page }) => {
		await page.goto(`/reviews/${addUnfinishedReview(status, problem)}`);
		await expect(page.getByRole('heading', { name: title })).toBeVisible();
		await checkPage(page);
	});
}

test('a link that is not a pull request', async ({ page }) => {
	await page.goto('/');
	await page.getByLabel('GitHub pull request link').fill('https://github.com/owner/repo/issues/1');
	await page.getByRole('button', { name: 'Start review' }).click();
	await expect(page.getByRole('alert')).toContainText("This isn't a GitHub pull request link.");
	await checkPage(page);
});

test('the page says when the worker is not running', async ({ page }) => {
	await page.goto(`/reviews/${addUnfinishedReview('waiting', null)}`);
	await expect(page.getByRole('alert')).toContainText("The worker isn't running");
});
