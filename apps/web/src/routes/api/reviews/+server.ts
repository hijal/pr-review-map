import {
	findGitHubToken,
	getFileId,
	getPrDetails,
	GitHubLimitError,
	NoAccessError,
	parsePrLink,
	TooLargeToCompareError,
	UnreachableError
} from '@pr-review-map/collect';
import { canReviewPrivate, NewReview, type NewReviewFailure } from '@pr-review-map/core';
import { addReview, findSameReview, getSettings } from '@pr-review-map/db';
import { getLocale } from '#lib/paraglide/runtime.js';
import { getDatabase } from '#lib/server/database.ts';
import { HTTP_STATUS } from '#lib/server/http-status.ts';
import type { RequestHandler } from './$types';
import { isAiReady } from '#lib/server/ai.ts';
import { OWNER_GUIDANCE_FILE, PROMPT_VERSION } from '@pr-review-map/review';
import { readJson } from '#lib/server/read-json.ts';

const fail = (failure: NewReviewFailure, status: number) => Response.json(failure, { status });

export const POST: RequestHandler = async ({ request }) => {
	if (request.headers.get('content-type') !== 'application/json') {
		return new Response('Expected application/json', {
			status: HTTP_STATUS.UNSUPPORTED_MEDIA_TYPE
		});
	}
	const input = NewReview.safeParse(await readJson(request));
	const link = input.success ? parsePrLink(input.data.link) : undefined;
	if (!input.success || !link) {
		return fail({ reason: 'bad-link' }, HTTP_STATUS.BAD_REQUEST);
	}

	const db = getDatabase();
	const settings = getSettings(db);
	const { analyzer } = settings;
	const verifier = settings.verifier ?? analyzer;
	if (!analyzer || !verifier || !isAiReady(settings)) {
		return fail({ reason: 'ai-not-set-up' }, HTTP_STATUS.CONFLICT);
	}

	try {
		const token = await findGitHubToken();
		const { title, base, head, isPrivate } = await getPrDetails(link, token);
		const details = {
			repo: `${link.owner}/${link.repo}`,
			number: link.number,
			base,
			head,
			language: getLocale(),
			...analyzer,
			verifierProvider: verifier.provider,
			verifierModel: verifier.model,
			guidanceId: await getFileId(link, base, OWNER_GUIDANCE_FILE, token)
		};
		const sameId = input.data.isRepeat ? undefined : findSameReview(db, details, PROMPT_VERSION);
		if (sameId) {
			return Response.json({ id: sameId });
		}

		const choices = [analyzer, verifier];
		if (isPrivate && !choices.every((choice) => canReviewPrivate(choice, settings))) {
			return fail({ reason: 'private-not-allowed' }, HTTP_STATUS.FORBIDDEN);
		}
		if (isPrivate && !input.data.sendPrivate) {
			const provider = [...new Set(choices.map((choice) => choice.provider))].join(', ');
			return fail({ reason: 'confirm-private', provider }, HTTP_STATUS.CONFLICT);
		}
		const id = addReview(db, { ...details, title });
		return Response.json({ id }, { status: HTTP_STATUS.CREATED });
	} catch (error) {
		if (error instanceof NoAccessError) {
			return fail({ reason: 'no-access' }, HTTP_STATUS.NOT_FOUND);
		}
		if (error instanceof GitHubLimitError) {
			const resetsAt = error.resetsAt.toISOString();
			return fail({ reason: 'github-limit', resetsAt }, HTTP_STATUS.TOO_MANY_REQUESTS);
		}
		if (error instanceof TooLargeToCompareError) {
			return fail({ reason: 'too-large' }, HTTP_STATUS.CONTENT_TOO_LARGE);
		}
		if (error instanceof UnreachableError) {
			return fail({ reason: 'github-unreachable' }, HTTP_STATUS.BAD_GATEWAY);
		}
		console.error('GitHub request failed:', error instanceof Error ? error.message : error);
		return fail({ reason: 'github-failed' }, HTTP_STATUS.BAD_GATEWAY);
	}
};
