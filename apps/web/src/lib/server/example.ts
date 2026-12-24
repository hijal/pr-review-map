import { findExampleId, importReview, type Database } from '@pr-review-map/db';
import { example } from '#lib/server/example-review.ts';

export function openExample(db: Database) {
	return findExampleId(db) ?? importReview(db, example, 'example');
}
