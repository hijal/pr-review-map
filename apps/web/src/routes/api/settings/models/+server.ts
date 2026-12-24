import { getSettings } from '@pr-review-map/db';
import { listOpenRouterModels } from '@pr-review-map/review';
import { getDatabase } from '#lib/server/database.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async () => {
	const { openRouter } = getSettings(getDatabase());
	return Response.json(await listOpenRouterModels(openRouter.allowPaid));
};
