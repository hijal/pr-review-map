import type { AiSetup } from '@pr-review-map/core';
import { readEnvironment } from '@pr-review-map/review';

export function hasKey({ keyName }: AiSetup) {
	return Boolean(readEnvironment()[keyName]);
}
