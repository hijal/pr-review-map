import { findGitHubToken, getNewestCommit, parsePrLink } from '@pr-review-map/collect';
import type { NewestCheck } from '@pr-review-map/core';
import { getPrCheck, getReview, savePrCheck } from '@pr-review-map/db';
import { getDatabase } from '#lib/server/database.ts';
import { HTTP_STATUS } from '#lib/server/http-status.ts';
import type { RequestHandler } from './$types';

const CHECK_AGAIN_MS = 5 * 60_000;

export const GET: RequestHandler = async ({ params }) => {
	const db = getDatabase();
	const review = getReview(db, params.id);
	const link = review && parsePrLink(`https://github.com/${review.repo}/pull/${review.number}`);
	if (!link || review.number === null || review.source === 'example') {
		return new Response(null, { status: HTTP_STATUS.NOT_FOUND });
	}
	const { repo, number, createdAt } = review;
	const respond = (head: string) =>
		Response.json({ isOutdated: head !== review.head } satisfies NewestCheck);

	const last = getPrCheck(db, repo, number);
	const now = new Date();
	// A review can be newer than the last check, and then its commit is too
	if (
		last &&
		last.checkedAt >= createdAt &&
		now.getTime() - last.checkedAt.getTime() < CHECK_AGAIN_MS
	) {
		return respond(last.head);
	}
	try {
		const token = await findGitHubToken();
		const newest = (await getNewestCommit(link, { token, etag: last?.etag })) ?? last;
		if (!newest) {
			throw new Error('GitHub sent no commit');
		}
		savePrCheck(db, { repo, number, head: newest.head, etag: newest.etag, checkedAt: now });
		return respond(newest.head);
	} catch (error) {
		console.error(
			'Checking for new commits failed:',
			error instanceof Error ? error.message : error
		);
		return new Response(null, { status: HTTP_STATUS.BAD_GATEWAY });
	}
};
