import { ReviewStatePatch } from '@pr-review-map/core';
import { updateReviewState } from '@pr-review-map/db';
import { getDatabase } from '#lib/server/database.ts';
import { HTTP_STATUS } from '#lib/server/http-status.ts';
import type { RequestHandler } from './$types';
import { readJson } from '#lib/server/read-json.ts';

const statusCodes = {
	updated: HTTP_STATUS.NO_CONTENT,
	'not-found': HTTP_STATUS.NOT_FOUND,
	'unknown-item': HTTP_STATUS.BAD_REQUEST
};

export const PATCH: RequestHandler = async ({ params, request }) => {
	const patch = ReviewStatePatch.safeParse(await readJson(request));
	if (!patch.success) {
		return new Response('Invalid review state', { status: HTTP_STATUS.BAD_REQUEST });
	}

	const outcome = updateReviewState(getDatabase(), params.id, patch.data);
	return new Response(null, { status: statusCodes[outcome] });
};
