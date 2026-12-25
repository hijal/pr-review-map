import { getMonthlyCost, getSettings, hasUnknownCost, listUsageToday } from '@pr-review-map/db';
import { MAX_TEST_REQUESTS, PRICED_GEMINI_MODELS } from '@pr-review-map/review';
import { getDatabase } from '#lib/server/database.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => {
	const db = getDatabase();
	const now = new Date();
	return {
		settings: getSettings(db),
		usageToday: listUsageToday(db, now),
		monthlyCost: getMonthlyCost(db, now),
		hasUnknownCost: hasUnknownCost(db, now),
		usageResetsAt: new Date(
			Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)
		),
		geminiModels: PRICED_GEMINI_MODELS,
		testRequests: MAX_TEST_REQUESTS
	};
};
