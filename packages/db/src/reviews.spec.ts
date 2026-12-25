import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ReviewResult } from '@pr-review-map/core';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openDatabase, type Database } from './client.ts';
import { runMigrations } from './migrations.ts';
import {
	deleteReview,
	getReview,
	importReview,
	listReviews,
	updateReviewState
} from './reviews.ts';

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

	it('keeps the tick of a file named like an object property', () => {
		const [first] = example.files;
		const files = [...example.files, { ...first, path: 'constructor' }];
		const id = importReview(db, { ...example, files });
		updateReviewState(db, id, { filesRead: { constructor: true } });
		updateReviewState(db, id, { filesRead: { [first.path]: true } });
		expect(getReview(db, id)?.state.filesRead).toEqual(['constructor', first.path]);
	});

	it('remembers ticks, dismissals and notes', () => {
		const id = importReview(db, example);
		const [first, second] = example.files.map((file) => file.path);
		updateReviewState(db, id, { filesRead: { [first]: true, [second]: true } });
		updateReviewState(db, id, { filesRead: { [first]: false }, dismissed: { 'photo-path': true } });
		updateReviewState(db, id, { notes: 'Ask about old links' });
		expect(getReview(db, id)?.state).toEqual({
			filesRead: [second],
			dismissed: ['photo-path'],
			notes: 'Ask about old links'
		});
		expect(listReviews(db)).toMatchObject([
			{
				id,
				decision: 'request-changes',
				openFindings: example.findings.length - 1,
				filesRead: 1,
				totalFiles: example.files.length
			}
		]);
	});

	it('refuses ticks for files and findings that are not in the review', () => {
		const id = importReview(db, example);
		expect(updateReviewState(db, id, { filesRead: { 'nope.ts': true } })).toBe('unknown-item');
		expect(updateReviewState(db, id, { dismissed: { nope: true } })).toBe('unknown-item');
		expect(updateReviewState(db, 'nope', {})).toBe('not-found');
	});

	it('deletes the state with the review', () => {
		const id = importReview(db, example);
		updateReviewState(db, id, { notes: 'x' });
		deleteReview(db, id);
		expect(getReview(db, id)).toBeUndefined();
		expect(db.$client.prepare('select count(*) as n from review_state').get()).toEqual({ n: 0 });
	});

	it('refuses a relative data folder', () => {
		expect(() => openDatabase('data')).toThrow('absolute path');
	});
});
