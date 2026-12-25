import { GeneralSettings } from '@pr-review-map/core';
import { getSettings, saveSettings } from '@pr-review-map/db';
import { getDatabase } from '#lib/server/database.ts';
import { HTTP_STATUS } from '#lib/server/http-status.ts';
import type { RequestHandler } from './$types';
import { readJson } from '#lib/server/read-json.ts';

export const PUT: RequestHandler = async ({ request }) => {
	const input = GeneralSettings.safeParse(await readJson(request));
	if (!input.success) {
		const issues = input.error.issues.map(({ path, message }) => ({
			path: path.join('.'),
			message
		}));
		return Response.json({ issues }, { status: HTTP_STATUS.BAD_REQUEST });
	}
	const db = getDatabase();
	saveSettings(db, { ...getSettings(db), ...input.data });
	return new Response(null, { status: HTTP_STATUS.NO_CONTENT });
};
