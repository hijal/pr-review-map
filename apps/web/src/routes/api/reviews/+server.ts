import {
	findGitHubToken,
	getPrDetails,
	GitHubLimitError,
	NoAccessError,
	parsePrLink
} from '@pr-review-map/collect';
import { NewReview, type NewReviewFailure } from '@pr-review-map/core';
import { addReview } from '@pr-review-map/db';
import { getLocale } from '#lib/paraglide/runtime.js';
import { getDatabase } from '#lib/server/database.ts';
import { HTTP_STATUS } from '#lib/server/http-status.ts';
import type { RequestHandler } from './$types';

const fail = (failure: NewReviewFailure, status: number) => Response.json(failure, { status });

export const POST: RequestHandler = async ({ request }) => {
	const input = NewReview.safeParse(await request.json());
	const link = input.success ? parsePrLink(input.data.link) : undefined;
	if (!link) {
		return fail({ reason: 'bad-link' }, HTTP_STATUS.BAD_REQUEST);
	}

	try {
		const { title, base, head } = await getPrDetails(link, await findGitHubToken());
		const id = addReview(getDatabase(), {
			repo: `${link.owner}/${link.repo}`,
			number: link.number,
			title,
			base,
			head,
			language: getLocale()
		});
		return Response.json({ id }, { status: HTTP_STATUS.CREATED });
	} catch (error) {
		if (error instanceof NoAccessError) {
			return fail({ reason: 'no-access' }, HTTP_STATUS.NOT_FOUND);
		}
		if (error instanceof GitHubLimitError) {
			const resetsAt = error.resetsAt.toISOString();
			return fail({ reason: 'github-limit', resetsAt }, HTTP_STATUS.TOO_MANY_REQUESTS);
		}
		console.error('GitHub request failed:', error instanceof Error ? error.message : error);
		return fail({ reason: 'github-failed' }, HTTP_STATUS.BAD_GATEWAY);
	}
};
