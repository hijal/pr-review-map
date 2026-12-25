import { getReview, getSettings, isWorkerRunning } from '@pr-review-map/db';
import { error } from '@sveltejs/kit';
import { getDatabase } from '#lib/server/database.ts';
import { HTTP_STATUS } from '#lib/server/http-status.ts';
import type { PageServerLoad } from './$types';
import { highlightFindings } from '#lib/server/highlight.ts';
import { getActiveProvider } from '@pr-review-map/core';

export const load: PageServerLoad = async ({ params }) => {
	const db = getDatabase();
	const review = getReview(db, params.id);
	if (!review) {
		error(HTTP_STATUS.NOT_FOUND, 'Review not found');
	}
	const code = await highlightFindings(review.result ? review.result.findings : []);
	const ai = getActiveProvider(getSettings(db));
	return {
		...review,
		code,
		workerRunning: isWorkerRunning(db),
		activeModel: ai ? { provider: ai.provider, model: ai.model } : null
	};
};
