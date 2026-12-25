import {
	findGitHubToken,
	getPrDetails,
	GitHubLimitError,
	MissingCommitError,
	NoAccessError,
	parsePrLink,
	UnreachableError,
	withCollectedChange
} from '@pr-review-map/collect';
import {
	canReviewPrivate,
	hideSecrets,
	type ModelChoice,
	type Settings
} from '@pr-review-map/core';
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
	saveProgress,
	saveStepOutput,
	type Database,
	type Job,
	type JobOutcome
} from '@pr-review-map/db';
import { analyzeChange, createMeter, createModel, ModelError } from '@pr-review-map/review';

const RETRY_DELAY_MS = 10_000;
const RECONNECT_MS = 60_000;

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
	const { verifierProvider, verifierModel } = job.review;
	const link = parsePrLink(`https://github.com/${repo}/pull/${number}`);
	if (!link) {
		throw new Error('The review has no pull request number');
	}
	if (provider === null || model === null) {
		return { problem: 'ai-not-set-up', status: 'failed' };
	}

	const settings = getSettings(db);
	const createReviewer = (choice: ModelChoice) => ({
		model: createModel(
			choice,
			settings,
			process.env,
			createMeter(
				() => reserveForJob(db, job, choice, settings),
				(usage) => addUsage(db, choice, usage, { reviewId: id })
			)
		),
		canUseTools: canUseTools(db, choice)
	});
	const analyzerChoice = { provider, model };
	// Reviews from before the verifier have none
	const verifierChoice =
		verifierProvider !== null && verifierModel !== null
			? { provider: verifierProvider, model: verifierModel }
			: analyzerChoice;
	const analyzer = createReviewer(analyzerChoice);
	const verifier = createReviewer(verifierChoice);

	saveProgress(db, job, { step: 'collect', done: 0, total: 1 });
	const token = await findGitHubToken();
	const details = await getPrDetails(link, token);
	const isAllowed = [analyzerChoice, verifierChoice].every((choice) =>
		canReviewPrivate(choice, settings)
	);
	if (details.isPrivate && !isAllowed) {
		return { problem: 'private-not-allowed', status: 'failed' };
	}

	const repoUrl = `https://github.com/${repo}.git`;
	const result = await withCollectedChange({ repoUrl, base, head, tempRoot, token }, (change) =>
		analyzeChange({
			details: { ...details, base, head },
			change,
			language,
			settings,
			analyzer,
			verifier,
			isSizeConfirmed: job.review.sizeConfirmed,
			steps: {
				get: (name) => getStepOutput(db, job, name),
				save: (name, output) => saveStepOutput(db, job, name, output)
			},
			getUsage: () => getReviewUsage(db, id),
			onEstimate: (estimate) => saveEstimate(db, job, estimate),
			onProgress: (progress) => saveProgress(db, job, progress)
		})
	);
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
	const isOffline = error instanceof UnreachableError;
	const problem = isOffline ? 'no-connection' : 'unexpected';
	if (job.isLastAttempt) {
		return { problem, status: 'failed' };
	}
	const delayMs = isOffline ? RECONNECT_MS : RETRY_DELAY_MS;
	return { problem, retryAt: new Date(Date.now() + delayMs) };
}

// After a long sleep of the computer another worker can have this review, and both would pay for it
export function reserveForJob(db: Database, job: Job, choice: ModelChoice, settings: Settings) {
	if (!renewLease(db, job)) {
		throw new Error('The review was deleted or taken over by another worker');
	}
	return reserveRequest(db, choice, settings, { reviewId: job.review.id });
}
