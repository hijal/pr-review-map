import type { ModelChoice, Settings } from '@pr-review-map/core';
import { findProvider } from '@pr-review-map/review';

export function isAiReady(settings: Settings) {
	const { analyzer, verifier } = settings;
	return analyzer !== null && hasKey(analyzer) && (verifier === null || hasKey(verifier));

	function hasKey(choice: ModelChoice) {
		const provider = findProvider(choice.provider, settings);
		return Boolean(provider && process.env[provider.keyName]);
	}
}
