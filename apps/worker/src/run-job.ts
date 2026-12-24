import {
	findGitHubToken,
	getPrDetails,
	GitHubLimitError,
	MissingCommitError,
	NoAccessError,
	parsePrLink,
	withCollectedChange
} from '@pr-review-map/collect';
import { canReviewPrivate, hideSecrets } from '@pr-review-map/core';
import {
	addUsage,
	canUseTools,
	finishJob,
	getReviewUsage,
	getSettings,
	getStepOutput,
	HEARTBEAT_MS,
	renewLease,
	reserveRequest,
	saveEstimate,
	saveStep,
	saveStepOutput,
	type Database,
	type Job,
	type JobOutcome
} from '@pr-review-map/db';
import { analyzeChange, createModel, ModelError } from '@pr-review-map/review';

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
	const { id, repo, number, base, head, provider, model, language } = job.review;
	const link = parsePrLink(`https://github.com/${repo}/pull/${number}`);
	if (!link) {
		throw new Error('The review has no pull request number');
	}
	if (provider === null || model === null) {
		return { problem: 'ai-not-set-up', status: 'failed' };
	}

	const choice = { provider, model };
	const settings = getSettings(db);
	const reviewModel = createModel(choice, settings, process.env, {
		beforeRequest: () => {
			const retryAt = reserveRequest(db, choice, settings, { reviewId: id });
			if (retryAt) {
				throw new ModelError('limit-reached', 'My AI limit is reached', { retryAt, isReset: true });
			}
		},
		afterRequest: (usage) => addUsage(db, choice, usage, { reviewId: id })
	});

	saveStep(db, job, 'collect');
	const token = await findGitHubToken();
	const details = await getPrDetails(link, token);
	if (details.isPrivate && !canReviewPrivate(choice, settings)) {
		return { problem: 'private-not-allowed', status: 'failed' };
	}

	const repoUrl = `https://github.com/${repo}.git`;
	const result = await withCollectedChange({ repoUrl, base, head, tempRoot, token }, (change) => {
		saveStep(db, job, 'analyze');
		return analyzeChange({
			details: { ...details, base, head },
			change,
			language,
			settings,
			model: reviewModel,
			canUseTools: canUseTools(db, choice),
			isSizeConfirmed: job.review.sizeConfirmed,
			steps: {
				get: (name) => getStepOutput(db, job, name),
				save: (name, output) => saveStepOutput(db, job, name, output)
			},
			getUsage: () => getReviewUsage(db, id),
			onEstimate: (estimate) => saveEstimate(db, job, estimate)
		});
	});
	return { result };
}

function getOutcome(error: unknown, job: Job): JobOutcome {
	if (error instanceof NoAccessError) {
		return { problem: 'no-access', status: 'failed' };
	}
	if (error instanceof MissingCommitError) {
		return { problem: 'new-commit', status: 'failed' };
	}
	if (error instanceof GitHubLimitError) {
		return { problem: 'github-limit', retryAt: error.resetsAt, isReset: true };
	}
	if (error instanceof ModelError) {
		const { problem, retryAt, isReset } = error;
		if (problem === 'too-large') {
			return { problem, status: 'paused' };
		}
		return retryAt && (isReset || !job.isLastAttempt)
			? { problem, retryAt, isReset }
			: { problem, status: 'failed' };
	}
	if (job.isLastAttempt) {
		return { problem: 'unexpected', status: 'failed' };
	}
	return { problem: 'unexpected', retryAt: new Date(Date.now() + RETRY_DELAY_MS) };
}
