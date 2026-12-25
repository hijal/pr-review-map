import type { AiSetup } from '@pr-review-map/core';
import { ModelError } from './model-error.ts';
import type { Meter, ReviewModel } from './model.ts';
import { createOpenAiCompatibleModel } from './openai-compatible.ts';

export type Environment = Record<string, string | undefined>;

export function createModel(
	{ provider, model, baseUrl, keyName }: AiSetup,
	env: Environment,
	meter: Meter
): ReviewModel {
	const apiKey = env[keyName];
	if (!apiKey) {
		throw new ModelError('ai-not-set-up', `${keyName} is not set`);
	}
	return createOpenAiCompatibleModel({ provider, baseUrl, model, apiKey }, meter);
}
