import { listReviews } from '@pr-review-map/db';
import { getDatabase } from '#lib/server/database.ts';
import type { Actions, PageServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { openExample } from '#lib/server/example.ts';
import { HTTP_STATUS } from '#lib/server/http-status.ts';

const RECENT_COUNT = 5;

export const load: PageServerLoad = () => ({
	reviews: listReviews(getDatabase(), { limit: RECENT_COUNT })
});

export const actions: Actions = {
	example: () => {
		const id = openExample(getDatabase());
		redirect(HTTP_STATUS.SEE_OTHER, resolve('/reviews/[id]', { id }));
	}
};
