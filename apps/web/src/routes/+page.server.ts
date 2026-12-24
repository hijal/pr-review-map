import { listReviews } from '@pr-review-map/db';
import { getDatabase } from '#lib/server/database.ts';
import type { PageServerLoad } from './$types';

const RECENT_COUNT = 5;

export const load: PageServerLoad = () => ({
	reviews: listReviews(getDatabase(), { limit: RECENT_COUNT })
});
