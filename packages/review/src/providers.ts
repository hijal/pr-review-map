import { HTTP_STATUS, type AiSetup } from '@pr-review-map/core';
import { z } from 'zod';
import type { Environment } from './create-model.ts';
import { sendJson } from './http.ts';

export type ModelList =
	{ ok: true; models: string[] } | { ok: false; reason: 'missing-key' | 'refused' | 'failed' };

const modelList = z.object({
	data: z.array(z.object({ id: z.string(), supported_parameters: z.array(z.string()).nullish() }))
});

const REFUSED: number[] = [
	HTTP_STATUS.BAD_REQUEST,
	HTTP_STATUS.UNAUTHORIZED,
	HTTP_STATUS.FORBIDDEN
];

// Costs nothing, so it also checks the key
export async function listModels(
	{ baseUrl, keyName }: Pick<AiSetup, 'baseUrl' | 'keyName'>,
	env: Environment
): Promise<ModelList> {
	const apiKey = env[keyName];
	if (!apiKey) {
		return { ok: false, reason: 'missing-key' };
	}

	let answer;
	try {
		answer = await sendJson(`${baseUrl}/models`, {
			headers: { authorization: `Bearer ${apiKey}` }
		});
	} catch (error) {
		console.error('Loading the models failed:', error instanceof Error ? error.message : error);
		return { ok: false, reason: 'failed' };
	}
	if (REFUSED.includes(answer.status)) {
		return { ok: false, reason: 'refused' };
	}
	const list = modelList.safeParse(answer.body);
	if (answer.status !== HTTP_STATUS.OK || !list.success) {
		console.error(`Loading the models failed: the provider answered ${answer.status}`);
		return { ok: false, reason: 'failed' };
	}
	return {
		ok: true,
		models: list.data.data
			.filter(({ supported_parameters: supported }) => !supported || canReview(supported))
			.map(({ id }) => id)
			.sort()
	};
}

function canReview(supported: string[]) {
	return supported.includes('tools') && supported.includes('structured_outputs');
}
