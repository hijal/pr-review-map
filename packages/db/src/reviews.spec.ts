import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ReviewResult } from '@pr-review-map/core';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openDatabase, type Database } from './client.ts';
import { runMigrations } from './migrations.ts';
import { deleteReview, importReview, listReviews } from './reviews.ts';

const example = ReviewResult.parse(
	JSON.parse(
		readFileSync(new URL('../../../examples/parcel-tracker.review.json', import.meta.url), 'utf8')
	)
);

let dataDir: string;
let db: Database;

beforeEach(() => {
	dataDir = mkdtempSync(path.join(tmpdir(), 'pr-review-map-'));
	db = openDatabase(dataDir);
	runMigrations(db);
});

afterEach(() => {
	db.$client.close();
	rmSync(dataDir, { recursive: true });
});

describe('reviews', () => {
	it('keeps an imported review after a restart', () => {
		const id = importReview(db, example);
		db.$client.close();
		db = openDatabase(dataDir);
		runMigrations(db);
		expect(listReviews(db)).toMatchObject([
			{ id, repo: 'example/parcel-tracker', status: 'ready' }
		]);
	});

	it('finds reviews by title, repository and number', () => {
		importReview(db, example);
		for (const search of ['PHOTOS', 'parcel', '42']) {
			expect(listReviews(db, { search })).toHaveLength(1);
		}
		expect(listReviews(db, { search: '%' })).toHaveLength(0);
	});

	it('deletes a review once', () => {
		const id = importReview(db, example);
		expect(deleteReview(db, id)).toBe(true);
		expect(deleteReview(db, id)).toBe(false);
	});

	it('refuses a relative data folder', () => {
		expect(() => openDatabase('data')).toThrow('absolute path');
	});
});
