import { parseReview } from '@pr-review-map/core';
import { findExampleId, importReview, type Database } from '@pr-review-map/db';
import exampleJson from '../../../../../examples/parcel-tracker.review.json?raw';

export function openExample(db: Database) {
	const existing = findExampleId(db);
	if (existing) {
		return existing;
	}

	const parsed = parseReview(exampleJson);
	if (!parsed.ok) {
		throw new Error(`The example review is broken: ${JSON.stringify(parsed.issues)}`);
	}
	return importReview(db, parsed.review, 'example');
}
