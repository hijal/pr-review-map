import { AiSetup, ModelChoice } from '@pr-review-map/core';
import { z } from 'zod';

const requestLimits = { requestsPerMinute: z.number(), requestsPerDay: z.number() };

// Settings saved before there was a single provider
const OldSettings = z.object({
	analyzer: ModelChoice.nullable(),
	geminiIsPaid: z.boolean(),
	openRouter: z.object(requestLimits),
	otherProviders: z.array(
		z.object({
			id: z.string(),
			baseUrl: z.string(),
			keyName: z.string(),
			...requestLimits,
			allowPrivate: z.boolean()
		})
	),
	monthlyCostLimit: z.unknown(),
	limits: z.unknown(),
	keepDays: z.unknown()
});

type OldSettings = z.infer<typeof OldSettings>;

// Settings saved while there was only one provider
const SingleProviderSettings = z.looseObject({ ai: AiSetup.nullable() });

export function convertOldSettings(value: unknown) {
	const old = OldSettings.safeParse(value);
	if (old.success) {
		const { monthlyCostLimit, limits, keepDays } = old.data;
		return { ...listProvider(getAiSetup(old.data)), monthlyCostLimit, limits, keepDays };
	}
	const single = SingleProviderSettings.safeParse(value);
	if (single.success) {
		const { ai, ...others } = single.data;
		return { ...listProvider(ai), ...others };
	}
	return value;
}

function getAiSetup(old: OldSettings): AiSetup | null {
	if (!old.analyzer) {
		return null;
	}
	const { provider, model } = old.analyzer;
	if (provider === 'gemini') {
		return {
			provider,
			model,
			baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
			keyName: 'GEMINI_API_KEY',
			requestsPerMinute: 20,
			requestsPerDay: 50,
			allowPrivate: old.geminiIsPaid
		};
	}
	if (provider === 'openrouter') {
		return {
			provider,
			model,
			baseUrl: 'https://openrouter.ai/api/v1',
			keyName: 'OPENROUTER_API_KEY',
			requestsPerMinute: old.openRouter.requestsPerMinute,
			requestsPerDay: old.openRouter.requestsPerDay,
			allowPrivate: false
		};
	}
	const other = old.otherProviders.find(({ id }) => id === provider);
	if (!other) {
		return null;
	}
	const { id, ...connection } = other;
	return { provider: id, model, ...connection };
}

function listProvider(ai: AiSetup | null) {
	return ai
		? { providers: [ai], activeProvider: ai.provider }
		: { providers: [], activeProvider: null };
}
