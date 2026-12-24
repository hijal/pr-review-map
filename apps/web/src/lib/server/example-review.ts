import { parseReview } from '@pr-review-map/core';
import exampleJson from '../../../../../examples/parcel-tracker.review.json?raw';

const parsed = parseReview(exampleJson);
if (!parsed.ok) {
	throw new Error(`The example review is broken: ${JSON.stringify(parsed.issues)}`);
}

export const example = parsed.review;
