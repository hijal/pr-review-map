import {
	findGitHubToken,
	GitHubLimitError,
	NoAccessError,
	withCollectedChange
} from '@pr-review-map/collect';
import { hideSecrets } from '@pr-review-map/core';
import {
	finishJob,
	HEARTBEAT_MS,
	renewLease,
	saveStep,
	type Database,
	type Job,
	type JobOutcome
} from '@pr-review-map/db';

const RETRY_DELAY_MS = 10_000;

export async function runJob(
	db: Database,
	job: Job,
	work: () => Promise<JobOutcome>
): Promise<void> {
	const timer = setInterval(() => renewLease(db, job), HEARTBEAT_MS);
	try {
		finishJob(db, job, await work());
	} catch (error) {
		const message = hideSecrets(error instanceof Error ? error.message : String(error));
		console.error(`Review ${job.review.id} stopped: ${message}`);
		finishJob(db, job, getOutcome(error, job), message);
	} finally {
		clearInterval(timer);
	}
}

export async function review(db: Database, job: Job, tempRoot: string): Promise<JobOutcome> {
	const { repo, number, base, head } = job.review;
	if (number === null) {
		throw new Error('The review has no pull request number');
	}

	saveStep(db, job, 'collect');
	await withCollectedChange(
		{
			repoUrl: `https://github.com/${repo}.git`,
			number,
			base,
			head,
			tempRoot,
			token: await findGitHubToken()
		},
		({ files }) => {
			console.log(`Review ${job.review.id}: read ${files.length} changed files`);
			return Promise.resolve();
		}
	);
	return { problem: 'ai-not-set-up', status: 'paused' };
}

function getOutcome(error: unknown, job: Job): JobOutcome {
	if (error instanceof NoAccessError) {
		return { problem: 'no-access', status: 'failed' };
	}
	if (error instanceof GitHubLimitError) {
		return { problem: 'github-limit', retryAt: error.resetsAt };
	}
	if (job.isLastAttempt) {
		return { problem: 'unexpected', status: 'failed' };
	}
	return { problem: 'unexpected', retryAt: new Date(Date.now() + RETRY_DELAY_MS) };
}
