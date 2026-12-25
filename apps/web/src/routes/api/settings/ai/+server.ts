import { ActiveProvider, AiSetup } from '@pr-review-map/core';
import { getSettings, saveSettings } from '@pr-review-map/db';
import { getDatabase } from '#lib/server/database.ts';
import { HTTP_STATUS } from '#lib/server/http-status.ts';
import { readJson } from '#lib/server/read-json.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
	if (request.headers.get('content-type') !== 'application/json') {
		return new Response('Expected application/json', {
			status: HTTP_STATUS.UNSUPPORTED_MEDIA_TYPE
		});
	}
	const input = AiSetup.safeParse(await readJson(request));
	if (!input.success) {
		return new Response('Expected a provider with a model', { status: HTTP_STATUS.BAD_REQUEST });
	}
	const ai = input.data;
	const db = getDatabase();
	const settings = getSettings(db);
	if (settings.providers.some(({ provider }) => provider === ai.provider)) {
		return new Response('This name is taken', { status: HTTP_STATUS.CONFLICT });
	}
	saveSettings(db, {
		...settings,
		providers: [...settings.providers, ai],
		activeProvider: settings.activeProvider ?? ai.provider
	});
	return new Response(null, { status: HTTP_STATUS.CREATED });
};

export const PATCH: RequestHandler = async ({ request }) => {
	const input = ActiveProvider.safeParse(await readJson(request));
	if (!input.success) {
		return new Response('Expected the name of a provider', { status: HTTP_STATUS.BAD_REQUEST });
	}
	const { activeProvider } = input.data;
	const db = getDatabase();
	const settings = getSettings(db);
	if (!settings.providers.some(({ provider }) => provider === activeProvider)) {
		return new Response('No such provider', { status: HTTP_STATUS.NOT_FOUND });
	}
	saveSettings(db, { ...settings, activeProvider });
	return new Response(null, { status: HTTP_STATUS.NO_CONTENT });
};
