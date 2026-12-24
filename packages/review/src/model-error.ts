import type { ReviewProblem } from '@pr-review-map/core';

export class ModelError extends Error {
	readonly problem: ReviewProblem;
	readonly retryAt?: Date;
	// True when the limit is known to reset at `retryAt`
	readonly isReset: boolean;

	constructor(
		problem: ReviewProblem,
		message: string,
		{ retryAt, isReset = false }: { retryAt?: Date; isReset?: boolean } = {}
	) {
		super(message);
		this.problem = problem;
		this.retryAt = retryAt;
		this.isReset = isReset;
	}
}

export function busyError(message: string, waitMs = 90_000) {
	return new ModelError('model-busy', message, { retryAt: new Date(Date.now() + waitMs) });
}
