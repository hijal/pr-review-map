import { HTTP_STATUS, type AiSetup } from '@pr-review-map/core';
import type { ListedModel, ModelList } from '@pr-review-map/review';
import { m } from '#lib/paraglide/messages.js';

export const NEW_AI_SETUP: AiSetup = {
	provider: '',
	model: '',
	baseUrl: '',
	keyName: '',
	requestsPerMinute: 20,
	requestsPerDay: 50,
	allowPrivate: false
};

export type LoadedModels =
	| { models: ListedModel[] }
	// The name can still be typed when only the list is missing
	| { problem: string; canTypeName: boolean };

export async function loadModels({ baseUrl, keyName }: AiSetup): Promise<LoadedModels> {
	try {
		const response = await fetch('/api/settings/models', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ baseUrl, keyName })
		});
		if (response.status === HTTP_STATUS.BAD_REQUEST) {
			return { problem: m.ai_invalid(), canTypeName: false };
		}
		if (!response.ok) {
			throw new Error(`The app answered ${response.status}`);
		}
		const list = (await response.json()) as ModelList;
		if (list.ok) {
			return { models: list.models };
		}
		const problems: Record<typeof list.reason, () => string> = {
			'missing-key': () => m.key_missing({ name: keyName }),
			refused: m.model_list_refused,
			failed: m.model_list_failed
		};
		return { problem: problems[list.reason](), canTypeName: list.reason === 'failed' };
	} catch {
		return { problem: m.start_no_answer(), canTypeName: false };
	}
}
