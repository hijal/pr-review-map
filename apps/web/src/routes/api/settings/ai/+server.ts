import { AiSetup } from '@pr-review-map/core';
import { getSettings, saveSettings } from '@pr-review-map/db';
import { getDatabase } from '#lib/server/database.ts';
import { HTTP_STATUS } from '#lib/server/http-status.ts';
import { readJson } from '#lib/server/read-json.ts';
import type { RequestHandler } from './$types';

export const PUT: RequestHandler = async ({ request }) => {
	const input = AiSetup.safeParse(await readJson(request));
	if (!input.success) {
		return new Response('Expected a provider with a model', { status: HTTP_STATUS.BAD_REQUEST });
	}
	const db = getDatabase();
	const ai = input.data;
	const settings = getSettings(db);
	const others = settings.providers.filter(({ provider }) => provider !== ai.provider);
	saveSettings(db, { ...settings, providers: [...others, ai], activeProvider: ai.provider });
	return new Response(null, { status: HTTP_STATUS.NO_CONTENT });
};
