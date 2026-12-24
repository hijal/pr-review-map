import type { Settings } from '@pr-review-map/core';
import { findProvider } from '@pr-review-map/review';

export function isAiReady({ analyzer, ...settings }: Settings) {
	const provider = analyzer && findProvider(analyzer.provider, { analyzer, ...settings });
	return Boolean(provider && process.env[provider.keyName]);
}
