import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkPage, expect, test } from './fixtures.ts';

const FOLDER = fileURLToPath(new URL('../build-demo', import.meta.url));
// Nothing listens here. The files come straight from the folder, as on a static host
const SITE = 'http://localhost:4173/pr-review-map';

let missing: string[];

test.beforeEach(async ({ page }) => {
	missing = [];
	await page.route('**/*', async (route) => {
		const url = new URL(route.request().url());
		const file = url.href.startsWith(`${SITE}/`)
			? FOLDER + url.pathname.slice(new URL(SITE).pathname.length).replace(/\/$/, '/index.html')
			: '';
		if (existsSync(file)) {
			await route.fulfill({ path: file });
		} else {
			missing.push(url.href);
			await route.abort();
		}
	});
});

test.afterEach(() => {
	expect(missing).toEqual([]);
});

test('the demo opens from a static folder', async ({ page }) => {
	await page.goto(`${SITE}/`);
	await checkPage(page);
	await page.getByRole('link', { name: 'example' }).click();
	await expect(page.getByRole('heading', { name: 'Findings' })).toBeVisible();
	await expect(page.getByText('This is a read-only demo')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Dismiss' })).toHaveCount(0);
	await expect(page.getByRole('checkbox')).toHaveCount(0);
	await expect(page.getByRole('textbox')).toHaveCount(0);
	await checkPage(page);
});

test('the map, tour and filters work in the demo', async ({ page }) => {
	await page.goto(`${SITE}/reviews/example/?severity=high`);
	await expect(page.getByRole('article')).toHaveCount(1);
	const box = page.getByRole('button', { name: 'Save photo High risk' });
	await box.click();
	await expect(box).toHaveAttribute('aria-expanded', 'true');
	await page.getByRole('button', { name: 'Next' }).click();
	await expect(page.getByText('Step 2 of 5')).toBeVisible();

	await page.reload();
	await expect(page.getByText('Step 2 of 5')).toBeVisible();
	await expect(page.getByRole('article')).toHaveCount(1);
});

test('review text cannot close the script tag', () => {
	const html = readFileSync(`${FOLDER}/reviews/example/index.html`, 'utf8');
	expect(html).toContain('A file name with \\u003C/script>');
	expect(html).not.toContain('A file name with </script>');
});
