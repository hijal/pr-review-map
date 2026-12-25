import { ModelChoice } from '@pr-review-map/core';
import { addUsage, getSettings, reserveRequest, saveCanUseTools } from '@pr-review-map/db';
import { createMeter, createModel, ModelError, testModel } from '@pr-review-map/review';
import { getLocale } from '#lib/paraglide/runtime.js';
import { getDatabase } from '#lib/server/database.ts';
import { HTTP_STATUS } from '#lib/server/http-status.ts';
import type { ModelTestAnswer } from '#lib/settings-api.ts';
import type { RequestHandler } from './$types';
import { readJson } from '#lib/server/read-json.ts';

const answer = (body: ModelTestAnswer) => Response.json(body);

export const POST: RequestHandler = async ({ request }) => {
	if (request.headers.get('content-type') !== 'application/json') {
		return new Response('Expected application/json', {
			status: HTTP_STATUS.UNSUPPORTED_MEDIA_TYPE
		});
	}
	const input = ModelChoice.safeParse(await readJson(request));
	if (!input.success) {
		return new Response('Expected a provider and a model', { status: HTTP_STATUS.BAD_REQUEST });
	}

	const choice = input.data;
	const db = getDatabase();
	const settings = getSettings(db);
	try {
		const model = createModel(
			choice,
			settings,
			process.env,
			createMeter(
				() => reserveRequest(db, choice, settings),
				(usage) => addUsage(db, choice, usage)
			)
		);
		const test = await testModel(model, getLocale());
		if (test.structured) {
			saveCanUseTools(db, choice, test.canUseTools);
		}
		return answer({ ok: true, test });
	} catch (error) {
		if (error instanceof ModelError) {
			console.error('Model test stopped:', error.message);
			return answer({ ok: false, problem: error.problem, retryAt: error.retryAt?.toISOString() });
		}
		throw error;
	}
};
