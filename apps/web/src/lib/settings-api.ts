import type { ReviewProblem } from '@pr-review-map/core';
import type { KeyCheck, ModelTest } from '@pr-review-map/review';

export type ModelTestAnswer =
	{ ok: true; test: ModelTest } | { ok: false; problem: ReviewProblem; retryAt?: string };

export type ConnectionChecks = {
	git: boolean;
	github: boolean;
	worker: boolean;
	keys: ({ provider: string } & (KeyCheck | { result: 'missing' }))[];
};
