import { getReview, isWorkerRunning } from '@pr-review-map/db';
import { error } from '@sveltejs/kit';
import { getDatabase } from '#lib/server/database.ts';
import { HTTP_STATUS } from '#lib/server/http-status.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
	const db = getDatabase();
	const review = getReview(db, params.id);
	if (!review) {
		error(HTTP_STATUS.NOT_FOUND, 'Review not found');
	}
	return { ...review, workerRunning: isWorkerRunning(db) };
};
