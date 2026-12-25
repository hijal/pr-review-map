import { getReview } from '@pr-review-map/db';
import { getDatabase } from '#lib/server/database.ts';
import { exportFileName } from '#lib/server/export-file.ts';
import { HTTP_STATUS } from '#lib/server/http-status.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ params }) => {
	const review = getReview(getDatabase(), params.id);
	if (!review?.result) {
		return new Response(null, { status: HTTP_STATUS.NOT_FOUND });
	}
	const filename = exportFileName(review);
	return new Response(`${JSON.stringify(review.result, null, '\t')}\n`, {
		headers: {
			'content-type': 'application/json; charset=utf-8',
			'content-disposition': `attachment; filename="${filename}"`,
			'cache-control': 'no-store'
		}
	});
};
