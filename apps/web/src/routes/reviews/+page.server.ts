import { listReviews } from '@pr-review-map/db';
import { getDatabase } from '#lib/server/database.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ url }) => {
	const search = url.searchParams.get('q')?.trim() ?? '';
	return { search, reviews: listReviews(getDatabase(), { search }) };
};
