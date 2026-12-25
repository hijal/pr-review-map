import { AiSetup } from '@pr-review-map/core';
import { getSettings, saveSettings } from '@pr-review-map/db';
import { getDatabase } from '#lib/server/database.ts';
import { HTTP_STATUS } from '#lib/server/http-status.ts';
import { readJson } from '#lib/server/read-json.ts';
import type { RequestHandler } from './$types';

export const PUT: RequestHandler = async ({ params, request }) => {
	const input = AiSetup.safeParse(await readJson(request));
	// Reviews and request limits belong to the name, so it stays the same
	if (!input.success || input.data.provider !== params.provider) {
		return new Response('Expected this provider with a model', {
			status: HTTP_STATUS.BAD_REQUEST
		});
	}
	const ai = input.data;
	const db = getDatabase();
	const settings = getSettings(db);
	if (!settings.providers.some(({ provider }) => provider === ai.provider)) {
		return new Response('No such provider', { status: HTTP_STATUS.NOT_FOUND });
	}
	const providers = settings.providers.map((item) => (item.provider === ai.provider ? ai : item));
	saveSettings(db, { ...settings, providers });
	return new Response(null, { status: HTTP_STATUS.NO_CONTENT });
};

export const DELETE: RequestHandler = ({ params }) => {
	const db = getDatabase();
	const settings = getSettings(db);
	const providers = settings.providers.filter(({ provider }) => provider !== params.provider);
	if (settings.activeProvider === params.provider && providers.length > 0) {
		return new Response('Use another provider first', { status: HTTP_STATUS.CONFLICT });
	}
	saveSettings(db, {
		...settings,
		providers,
		activeProvider: providers.length > 0 ? settings.activeProvider : null
	});
	return new Response(null, { status: HTTP_STATUS.NO_CONTENT });
};
