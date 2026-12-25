import type { Settings } from '@pr-review-map/core';

export function isAiReady({ ai }: Settings) {
	return ai !== null && Boolean(process.env[ai.keyName]);
}
