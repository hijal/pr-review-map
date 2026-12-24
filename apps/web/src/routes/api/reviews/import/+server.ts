import { parseReview } from '@pr-review-map/core';
import { importReview } from '@pr-review-map/db';
import type { ImportFailure } from '#lib/import-failure.ts';
import { getDatabase } from '#lib/server/database.ts';
import { HTTP_STATUS } from '#lib/server/http-status.ts';
import type { RequestHandler } from './$types';

const MAX_BYTES = 5 * 1024 * 1024;

const tooLarge = () =>
	Response.json({ reason: 'too-large', issues: [] } satisfies ImportFailure, {
		status: HTTP_STATUS.CONTENT_TOO_LARGE
	});

export const POST: RequestHandler = async ({ request }) => {
	if (request.headers.get('content-type') !== 'application/json') {
		return new Response('Expected application/json', {
			status: HTTP_STATUS.UNSUPPORTED_MEDIA_TYPE
		});
	}
	if (Number(request.headers.get('content-length')) > MAX_BYTES) {
		return tooLarge();
	}

	const json = await request.text();
	if (Buffer.byteLength(json) > MAX_BYTES) {
		return tooLarge();
	}

	const parsed = parseReview(json);
	if (!parsed.ok) {
		const failure: ImportFailure = { reason: parsed.reason, issues: parsed.issues };
		return Response.json(failure, { status: HTTP_STATUS.BAD_REQUEST });
	}

	const id = importReview(getDatabase(), parsed.review);
	return Response.json({ id }, { status: HTTP_STATUS.CREATED });
};
