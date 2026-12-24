import {
	findGitHubToken,
	getPrDetails,
	GitHubLimitError,
	NoAccessError,
	parsePrLink
} from '@pr-review-map/collect';
import { canReviewPrivate, NewReview, type NewReviewFailure } from '@pr-review-map/core';
import { addReview, getSettings } from '@pr-review-map/db';
import { getLocale } from '#lib/paraglide/runtime.js';
import { getDatabase } from '#lib/server/database.ts';
import { HTTP_STATUS } from '#lib/server/http-status.ts';
import type { RequestHandler } from './$types';
import { isAiReady } from '#lib/server/ai.ts';

const fail = (failure: NewReviewFailure, status: number) => Response.json(failure, { status });

export const POST: RequestHandler = async ({ request }) => {
	if (request.headers.get('content-type') !== 'application/json') {
		return new Response('Expected application/json', {
			status: HTTP_STATUS.UNSUPPORTED_MEDIA_TYPE
		});
	}
	const input = NewReview.safeParse(await request.json());
	const link = input.success ? parsePrLink(input.data.link) : undefined;
	if (!input.success || !link) {
		return fail({ reason: 'bad-link' }, HTTP_STATUS.BAD_REQUEST);
	}

	const db = getDatabase();
	const settings = getSettings(db);
	const { analyzer } = settings;
	if (!analyzer || !isAiReady(settings)) {
		return fail({ reason: 'ai-not-set-up' }, HTTP_STATUS.CONFLICT);
	}

	try {
		const { title, base, head, isPrivate } = await getPrDetails(link, await findGitHubToken());
		if (isPrivate && !canReviewPrivate(analyzer, settings)) {
			return fail({ reason: 'private-not-allowed' }, HTTP_STATUS.FORBIDDEN);
		}
		if (isPrivate && !input.data.sendPrivate) {
			const { provider } = analyzer;
			return fail({ reason: 'confirm-private', provider }, HTTP_STATUS.CONFLICT);
		}
		const id = addReview(db, {
			repo: `${link.owner}/${link.repo}`,
			number: link.number,
			title,
			base,
			head,
			language: getLocale(),
			...analyzer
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
