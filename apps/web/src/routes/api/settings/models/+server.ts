import { AiSetup } from '@pr-review-map/core';
import { listModels, readEnvironment } from '@pr-review-map/review';
import { HTTP_STATUS } from '#lib/server/http-status.ts';
import { readJson } from '#lib/server/read-json.ts';
import type { RequestHandler } from './$types';

const Connection = AiSetup.pick({ baseUrl: true, keyName: true });

export const POST: RequestHandler = async ({ request }) => {
	if (request.headers.get('content-type') !== 'application/json') {
		return new Response('Expected application/json', {
			status: HTTP_STATUS.UNSUPPORTED_MEDIA_TYPE
		});
	}
	const input = Connection.safeParse(await readJson(request));
	if (!input.success) {
		return new Response('Expected a base URL and a key variable', {
			status: HTTP_STATUS.BAD_REQUEST
		});
	}
	return Response.json(await listModels(input.data, readEnvironment()));
};
