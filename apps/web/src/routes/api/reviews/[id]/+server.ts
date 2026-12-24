import { deleteReview } from '@pr-review-map/db';
import { getDatabase } from '#lib/server/database.ts';
import { HTTP_STATUS } from '#lib/server/http-status.ts';
import type { RequestHandler } from './$types';

export const DELETE: RequestHandler = ({ params }) => {
	const deleted = deleteReview(getDatabase(), params.id);
	return new Response(null, { status: deleted ? HTTP_STATUS.NO_CONTENT : HTTP_STATUS.NOT_FOUND });
};
