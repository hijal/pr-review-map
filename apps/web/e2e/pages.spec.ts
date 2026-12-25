import type { Page } from '@playwright/test';
import {
	addOutdatedReview,
	addStoppedReview,
	addUnfinishedReview,
	checkPage,
	expect,
	NEWEST_COMMIT,
	resetDatabase,
	setActiveModel,
	startRunningReview,
	test
} from './fixtures.ts';

test.afterEach(resetDatabase);

test('home, list, import and settings pages', async ({ page }) => {
	for (const path of ['/', '/reviews', '/import', '/settings']) {
		await page.goto(path);
		await checkPage(page);
	}
});

test('the home page animation can be paused', async ({ page }) => {
	const countRunning = () =>
		page.evaluate(
			() =>
				document
					.getAnimations()
					.filter(
						(item) =>
							item.playState === 'running' && item.effect?.getTiming().iterations === Infinity
					).length
		);
	await page.goto('/');
	await page.getByRole('button', { name: 'Pause' }).click();
	await expect.poll(countRunning).toBe(0);
	await page.getByRole('button', { name: 'Play' }).click();
	await expect.poll(countRunning).toBeGreaterThan(0);
});

test('a long page has a button back to the top', async ({ page }) => {
	await page.goto('/settings');
	const button = page.getByRole('button', { name: 'Back to top' });
	await expect(button).toBeHidden();
	await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
	await expect(button).toBeVisible();
	await checkPage(page);
	await button.click();
	await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
	await expect(button).toBeHidden();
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
	['paused', 'too-large', 'This review needs more than your limits allow'],
	['paused', 'model-busy', 'The AI model is busy'],
	['paused', 'limit-reached', 'Your AI limit is reached'],
	['paused', 'github-limit', "GitHub's request limit is reached"],
	['paused', 'ai-not-set-up', 'No AI model is ready'],
	['failed', 'no-access', "This computer can't read the pull request"],
	['failed', 'free-use-ended', 'Free use of this model has ended'],
	['failed', 'bad-key', 'The AI provider refused the key'],
	['failed', 'no-credit', 'The AI account has no credit left'],
	['failed', 'model-unavailable', "This AI model can't be used"],
	['failed', 'model-refused', 'The AI provider refused the request'],
	['failed', 'bad-answer', 'The AI gave an unusable answer twice'],
	['failed', 'private-not-allowed', 'This AI model may not get private code'],
	['failed', 'new-commit', 'The reviewed commit is gone'],
	['failed', 'no-connection', 'No connection'],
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

test('a pull request that GitHub cannot compare', async ({ page }) => {
	await page.route('**/api/reviews', (route) =>
		route.fulfill({ status: 413, json: { reason: 'too-large' } })
	);
	await page.goto('/');
	await page.getByLabel('GitHub pull request link').fill('https://github.com/owner/repo/pull/1');
	await page.getByRole('button', { name: 'Start review' }).click();
	await expect(page.getByRole('alert')).toContainText('too big for GitHub to compare');
});

test('the page says when the worker is not running', async ({ page }) => {
	await page.goto(`/reviews/${addUnfinishedReview('waiting', null)}`);
	await expect(page.getByRole('alert')).toContainText("The worker isn't running");
});

const models = [
	{ name: 'maker-a/one', isFree: false },
	{ name: 'maker-b/two', isFree: true }
];

async function addProvider(page: Page, name: string) {
	await page.getByRole('button', { name: 'Add a provider' }).click();
	const modal = page.getByRole('dialog', { name: 'Add your AI provider' });
	await modal.getByLabel('Short name').fill(name);
	await modal.getByLabel('Base URL').fill('https://ai.example/v1');
	await modal.getByLabel('Key variable in .env').fill('OTHER_API_KEY');
	await modal.getByRole('button', { name: 'Next' }).click();
	const list = page.getByRole('dialog', { name: 'Choose a model' });
	await list.getByText('one', { exact: true }).click();
	await list.getByRole('button', { name: 'Save provider' }).click();
	return list;
}

test('providers can be added, switched, edited and removed', async ({ page }) => {
	await page.route('**/api/settings/models', (route) =>
		route.fulfill({ json: { ok: true, models } })
	);
	await page.goto('/settings');
	await expect(await addProvider(page, 'first')).toBeHidden();
	await expect(await addProvider(page, 'second')).toBeHidden();
	const providers = page.getByRole('region', { name: 'AI providers' }).getByRole('listitem');
	await expect(providers).toHaveCount(2);
	await expect(providers.filter({ hasText: 'Active' })).toContainText('first');
	await checkPage(page);

	const taken = await addProvider(page, 'second');
	await expect(taken.getByRole('alert')).toContainText('already have a provider with this name');
	await taken.getByRole('button', { name: 'Cancel' }).click();

	await expect(page.getByRole('button', { name: 'Remove first' })).toBeDisabled();
	await page.getByRole('button', { name: 'Use this: second' }).click();
	await expect(providers.filter({ hasText: 'Active' })).toContainText('second');
	await page.getByRole('button', { name: 'Remove first' }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Remove' }).click();
	await expect(providers).toHaveCount(1);

	await page.getByRole('button', { name: 'Edit second' }).click();
	const editor = page.getByRole('dialog', { name: 'Edit second' });
	await editor.getByRole('button', { name: 'Test this model' }).click();
	await expect(editor.getByText("The test couldn't finish: No AI model is ready")).toBeVisible();
	await checkPage(page);
	await editor.getByRole('button', { name: 'Model name' }).click();
	const list = page.getByRole('dialog', { name: 'Choose a model' });
	await list.getByRole('button', { name: 'Free' }).click();
	await expect(list.getByRole('radio')).toHaveCount(1);
	await list.getByText('two', { exact: true }).click();
	await list.getByRole('button', { name: 'Use this model' }).click();
	await expect(editor.getByRole('button', { name: 'Model name' })).toContainText('maker-b/two');
	await editor.getByRole('button', { name: 'Save provider' }).click();
	await expect(editor).toBeHidden();

	await page.reload();
	await expect(providers).toContainText('maker-b/two');
	await page.getByRole('button', { name: 'Check connections' }).click();
	await expect(page.getByText("OTHER_API_KEY isn't in .env.")).toBeVisible();
	await page.getByRole('button', { name: 'Remove second' }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Remove' }).click();
	await expect(page.getByText('No provider yet').first()).toBeVisible();
});

test('other settings are saved without changing the providers', async ({ page }) => {
	await page.route('**/api/settings/models', (route) =>
		route.fulfill({ json: { ok: true, models } })
	);
	await page.goto('/settings');
	await expect(await addProvider(page, 'first')).toBeHidden();
	await page.getByLabel('Cost limit per month, in dollars').fill('3');
	await page.getByRole('button', { name: 'Save settings' }).click();
	await expect(page.getByText('Settings saved.')).toBeVisible();
	await page.reload();
	await expect(page.getByLabel('Cost limit per month, in dollars')).toHaveValue('3');
	await expect(page.getByRole('button', { name: 'Edit first' })).toBeVisible();
});

test('the first review asks for a provider and a model', async ({ page }) => {
	await page.goto('/');
	await page.getByLabel('GitHub pull request link').fill('https://github.com/owner/repo/pull/1');
	const start = page.getByRole('button', { name: 'Start review', exact: true });
	await start.click();
	const modal = page.getByRole('dialog', { name: 'Add your AI provider' });
	await checkPage(page);
	await modal.getByRole('button', { name: 'Cancel' }).click();
	await expect(modal).toBeHidden();

	await start.click();
	await modal.getByLabel('Short name').fill('other');
	await modal.getByLabel('Base URL').fill('https://ai.example/v1');
	await modal.getByLabel('Key variable in .env').fill('OTHER_API_KEY');
	await modal.getByRole('button', { name: 'Next' }).click();
	await expect(modal.getByRole('alert')).toContainText("OTHER_API_KEY isn't in .env.");

	await page.route('**/api/settings/models', (route) =>
		route.fulfill({ json: { ok: true, models } })
	);
	await modal.getByRole('button', { name: 'Next' }).click();
	const list = page.getByRole('dialog', { name: 'Choose a model' });
	await list.getByLabel('Search 2 models').fill('two');
	await expect(list.getByRole('radio')).toHaveCount(1);
	await list.getByText('two', { exact: true }).click();
	await expect(list.getByRole('radio', { name: 'maker-b/two' })).toBeChecked();
	await checkPage(page);
	await list.getByRole('button', { name: 'Save and start review' }).click();
	await expect(list).toBeHidden();
	await expect(page.getByRole('alert')).toContainText("OTHER_API_KEY isn't in .env.");
});

const countLoadedFonts = (page: Page) =>
	page.evaluate(() => [...document.fonts].filter((font) => font.status === 'loaded').length);

test('the language can be changed', async ({ page }) => {
	await page.goto('/');
	expect(await countLoadedFonts(page)).toBe(0);
	await page.goto('/settings');
	await page.getByLabel('Language of the app and new reviews').selectOption('bn');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('সেটিংস');
	await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
	await expect.poll(() => countLoadedFonts(page)).toBe(1);
	await checkPage(page);
});

test('a stopped review can continue', async ({ page }) => {
	const id = addStoppedReview();
	await page.goto(`/reviews/${id}`);
	await expect(page.getByText('This is a very large pull request: 400 files')).toBeVisible();
	await checkPage(page);
	await page.getByRole('button', { name: 'Continue anyway' }).click();
	await expect(page.getByRole('heading', { name: 'Waiting to start' })).toBeVisible();
});

test('a stopped review can start again with the new model', async ({ page }) => {
	const id = addStoppedReview();
	const button = page.getByRole('button', { name: 'Start a new review with' });
	setActiveModel('gemini-4-hydrogen');
	await page.goto(`/reviews/${id}`);
	await expect(page.getByRole('button', { name: 'Continue anyway' })).toBeVisible();
	await expect(button).toBeHidden();

	setActiveModel('maker/a-new-model-with-a-long-name:free');
	await page.reload();
	await expect(button).toContainText('maker/a-new-model-with-a-long-name:free');
	await checkPage(page);
	await button.click();
	await expect(page.getByRole('alert')).toContainText("OTHER_API_KEY isn't in .env.");
});

test('a review says when the pull request has a newer commit', async ({ page }) => {
	const id = addOutdatedReview();
	// The answer comes from the saved check, not from GitHub
	await page.unroute(NEWEST_COMMIT);
	await page.goto(`/reviews/${id}`);
	await expect(page.getByText('This review is out of date')).toBeVisible();
	await checkPage(page);
	await page.getByRole('button', { name: 'Review the newest version' }).click();
	await expect(page.getByRole('dialog', { name: 'Add your AI provider' })).toBeVisible();
});

for (const connection of ['live', 'dropped'] as const) {
	test(`progress is shown while a review runs: ${connection}`, async ({ page }) => {
		if (connection === 'dropped') {
			await page.route('**/events', (route) => route.abort());
		}
		const review = startRunningReview();
		review.read(1);
		await page.goto(`/reviews/${review.id}`);
		await expect(page.getByText('Reading the changes (part 2 of 5)')).toBeVisible();
		review.read(2);
		await expect(page.getByText('Reading the changes (part 3 of 5)')).toBeVisible();
		review.stop();
		await expect(page.getByRole('button', { name: 'Review the newest version' })).toBeVisible();
		await checkPage(page);
	});
}

test('the title has room next to the buttons', async ({ page }) => {
	await page.goto(`/reviews/${addOutdatedReview()}`);
	for (const width of [360, 412, 480]) {
		await page.setViewportSize({ width, height: 800 });
		const title = await page.getByRole('heading', { level: 1 }).boundingBox();
		expect(title?.width).toBeGreaterThan(200);
	}
});

test('a failed delete is shown', async ({ page }) => {
	addUnfinishedReview('failed', 'unexpected');
	await page.route('**/api/reviews/*', (route) => route.abort());
	await page.goto('/reviews');
	await page.getByRole('button', { name: 'Delete Unfinished review' }).first().click();
	await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
	await expect(page.getByRole('alert')).toContainText("The review couldn't be deleted.");
});

test('a request that is not JSON is refused', async ({ request }) => {
	const options = { headers: { 'content-type': 'application/json' }, data: Buffer.from('{') };
	for (const response of [
		await request.post('/api/reviews', options),
		await request.put('/api/settings', options),
		await request.post('/api/settings/test-model', options),
		await request.post('/api/settings/models', options),
		await request.post('/api/settings/ai', options),
		await request.patch('/api/settings/ai', options),
		await request.put('/api/settings/ai/nope', options),
		await request.patch('/api/reviews/nope/state', options)
	]) {
		expect(response.status()).toBe(400);
	}
});
