import type { ReviewProblem } from '@pr-review-map/core';
import type { ModelList, ModelTest } from '@pr-review-map/review';

export type ModelTestAnswer =
	{ ok: true; test: ModelTest } | { ok: false; problem: ReviewProblem; retryAt?: string };

export type ModelListProblem = Extract<ModelList, { ok: false }>['reason'];

export type ProviderCheck = {
	provider: string;
	keyName: string;
	result: 'works' | ModelListProblem;
};

export type ConnectionChecks = {
	git: boolean;
	github: boolean;
	worker: boolean;
	providers: ProviderCheck[];
};
