import type { ParsedReview } from '@pr-review-map/core';

type InvalidReview = Extract<ParsedReview, { ok: false }>;

export type ImportFailure = {
	reason: InvalidReview['reason'] | 'too-large';
	issues: InvalidReview['issues'];
};
