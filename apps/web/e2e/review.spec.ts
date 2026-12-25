import path from 'node:path';
import {
	addedReviews,
	addReviewWithoutConnections,
	checkPage,
	EXAMPLE_FILE,
	expect,
	resetDatabase,
	test
} from './fixtures.ts';

test.beforeEach(async ({ page }) => {
	await page.goto('/import');
	await page.getByLabel('Review file').setInputFiles(EXAMPLE_FILE);
	await page.getByRole('button', { name: 'Import' }).click();
	await expect(page).toHaveURL(/\/reviews\/[0-9a-f-]{36}$/);
	addedReviews.push(path.basename(new URL(page.url()).pathname));
});

test.afterEach(resetDatabase);

test('ticks, dismissals and notes are still there after a reload', async ({ page }) => {
	await page.getByLabel('Mark src/uploads/save-photo.ts as read').check();
	await expect(page.getByText('601 of 665 added lines left to read')).toBeVisible();
	await page.getByRole('button', { name: 'Dismiss Only a normal photo is tested' }).click();
	await page.getByLabel('Only you can see these').fill('Ask about old links');
	await page.getByRole('button', { name: 'Save notes' }).click();
	await expect(page.getByText('Notes saved.')).toBeVisible();

	await page.reload();
	await expect(page.getByLabel('Mark src/uploads/save-photo.ts as read')).toBeChecked();
	await expect(page.getByText('Dismissed: 1')).toBeVisible();
	await expect(page.getByLabel('Only you can see these')).toHaveValue('Ask about old links');
});

test('code has colours', async ({ page }) => {
	const keyword = page.getByRole('article').locator('code span', { hasText: /^const$/ });
	await expect(keyword.first()).toHaveClass('text-code-keyword');
});

test('filters stay in the address', async ({ page }) => {
	await page.getByLabel('Severity').selectOption('High');
	await expect(page).toHaveURL(/severity=high/);
	await page.reload();
	await expect(page.getByRole('article')).toHaveCount(1);
});

test('the map and tour work with a keyboard', async ({ page }) => {
	const box = page.getByRole('button', { name: 'Save photo High risk' });
	await box.focus();
	await page.keyboard.press('Enter');
	await expect(box).toHaveAttribute('aria-expanded', 'true');
	await expect(page.getByText('Writes the photo to disk and records it')).toBeVisible();

	await page.getByRole('button', { name: 'Next' }).focus();
	await page.keyboard.press('Space');
	await expect(page.getByText('Step 2 of 5')).toBeVisible();
	await page.getByRole('button', { name: 'Play' }).focus();
	await page.keyboard.press('Enter');
	await page.keyboard.press('Enter');
	await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
});

test('filtered out findings can be inspected', async ({ page }) => {
	await page.getByText('Filtered out: 2').click();
	await expect(page.getByText('Any driver can upload to any delivery')).toBeVisible();
	await expect(
		page.getByText('A file name with </script> can break the parcel page')
	).toBeVisible();
});

test('a review can be found and deleted', async ({ page }) => {
	await page.goto('/reviews?q=parcel');
	const deleteButtons = page.getByRole('button', { name: 'Delete Example: add delivery photos' });
	const count = await deleteButtons.count();
	const modal = page.getByRole('dialog', { name: 'Delete this review?' });

	await deleteButtons.first().click();
	await expect(modal.getByRole('button', { name: 'Cancel' })).toBeFocused();
	await checkPage(page);
	await modal.getByRole('button', { name: 'Cancel' }).click();
	await expect(deleteButtons).toHaveCount(count);

	await deleteButtons.first().click();
	await modal.getByRole('button', { name: 'Delete' }).click();
	await expect(deleteButtons).toHaveCount(count - 1);
});

test('another finished review can be opened from a review', async ({ page }) => {
	const id = addReviewWithoutConnections();
	await page.route('**/api/reviews', (route) => route.fulfill({ json: { id } }));
	await page.getByRole('searchbox').fill('save-photo');
	await page.getByRole('button', { name: 'Review again' }).click();
	await expect(page).toHaveURL(new RegExp(id));
	await expect(page.getByRole('heading', { name: 'Map' })).toBeVisible();
	await expect(page.getByRole('searchbox')).toHaveValue('');
});
