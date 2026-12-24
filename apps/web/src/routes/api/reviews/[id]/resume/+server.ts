import { resumeReview } from '@pr-review-map/db';
import { getDatabase } from '#lib/server/database.ts';
import { HTTP_STATUS } from '#lib/server/http-status.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = ({ params }) => {
	const resumed = resumeReview(getDatabase(), params.id);
	return new Response(null, { status: resumed ? HTTP_STATUS.NO_CONTENT : HTTP_STATUS.CONFLICT });
};
