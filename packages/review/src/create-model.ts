import {
	GEMINI,
	isPaidOpenRouterModel,
	OPENROUTER,
	type ModelChoice,
	type Settings
} from '@pr-review-map/core';
import { createGeminiModel } from './gemini.ts';
import { ModelError } from './model-error.ts';
import type { Meter, ReviewModel } from './model.ts';
import { createOpenAiCompatibleModel } from './openai-compatible.ts';
import { PRICED_GEMINI_MODELS } from './prices.ts';
import { findProvider } from './providers.ts';

export type Environment = Record<string, string | undefined>;

export function createModel(
	{ provider, model }: ModelChoice,
	settings: Settings,
	env: Environment,
	meter: Meter
): ReviewModel {
	const found = findProvider(provider, settings);
	if (!found) {
		throw new ModelError('ai-not-set-up', `${provider} is not in the settings`);
	}
	const apiKey = env[found.keyName];
	if (!apiKey) {
		throw new ModelError('ai-not-set-up', `${found.keyName} is not set`);
	}

	if (provider === GEMINI) {
		if (settings.geminiIsPaid && !PRICED_GEMINI_MODELS.includes(model)) {
			throw new ModelError('model-unavailable', `The price of ${model} is not known`);
		}
		return createGeminiModel({ model, apiKey, isPaid: settings.geminiIsPaid }, meter);
	}
	if (isPaidOpenRouterModel({ provider, model }) && !settings.openRouter.allowPaid) {
		throw new ModelError('model-unavailable', `Paid ${OPENROUTER} models are turned off`);
	}
	return createOpenAiCompatibleModel({ provider, baseUrl: found.baseUrl, model, apiKey }, meter);
}
