import { GEMINI, HTTP_STATUS, OPENROUTER, type Settings } from '@pr-review-map/core';
import { z } from 'zod';
import { GEMINI_URL } from './gemini.ts';
import { sendJson } from './http.ts';

const OPENROUTER_URL = 'https://openrouter.ai/api/v1';

export type Provider = { id: string; baseUrl: string; keyName: string };

export function listProviders(settings: Settings): Provider[] {
	return [
		{ id: GEMINI, baseUrl: GEMINI_URL, keyName: 'GEMINI_API_KEY' },
		{ id: OPENROUTER, baseUrl: OPENROUTER_URL, keyName: 'OPENROUTER_API_KEY' },
		...settings.otherProviders.map(({ id, baseUrl, keyName }) => ({
			id,
			baseUrl: baseUrl.replace(/(?<!\/)\/+$/, ''),
			keyName
		}))
	];
}

export function findProvider(id: string, settings: Settings) {
	return listProviders(settings).find((provider) => provider.id === id);
}

export type KeyCheck = {
	result: 'works' | 'refused' | 'unreachable';
	freeRequests?: { remaining: number; limit: number };
};

const keyAnswer = z.object({
	data: z.object({
		free_model_daily_requests: z.object({ remaining: z.number(), limit: z.number() }).optional()
	})
});

// Costs nothing: it reads the key's details or the model list
export async function checkKey({ id, baseUrl }: Provider, apiKey: string): Promise<KeyCheck> {
	const path = id === OPENROUTER ? 'key' : 'models';
	const headers: Record<string, string> =
		id === GEMINI ? { 'x-goog-api-key': apiKey } : { authorization: `Bearer ${apiKey}` };
	let answer;
	try {
		answer = await sendJson(`${baseUrl}/${path}`, { headers });
	} catch (error) {
		console.error(`Checking the ${id} key failed:`, error instanceof Error ? error.message : error);
		return { result: 'unreachable' };
	}

	if (answer.status !== HTTP_STATUS.OK) {
		return {
			result: answer.status < HTTP_STATUS.INTERNAL_SERVER_ERROR ? 'refused' : 'unreachable'
		};
	}
	if (id !== OPENROUTER) {
		return { result: 'works' };
	}
	return {
		result: 'works',
		freeRequests: keyAnswer.parse(answer.body).data.free_model_daily_requests
	};
}

const modelList = z.object({
	data: z.array(z.object({ id: z.string(), supported_parameters: z.array(z.string()).nullish() }))
});

// Only models that support both tools and structured output
export async function listOpenRouterModels(allowPaid: boolean) {
	const { body } = await sendJson(`${OPENROUTER_URL}/models`, { headers: {} });
	return modelList
		.parse(body)
		.data.filter(({ id, supported_parameters: supported }) => {
			const isUsable = supported?.includes('tools') && supported.includes('structured_outputs');
			return isUsable && (allowPaid || id.endsWith(':free'));
		})
		.map(({ id }) => id)
		.sort();
}
