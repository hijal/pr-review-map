import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { hideSecrets, HTTP_STATUS } from '@pr-review-map/core';
import { Octokit, RequestError } from 'octokit';
import type { PrLink } from './pr-link.ts';

export type PrDetails = {
	link: PrLink;
	isPrivate: boolean;
	title: string;
	description: string;
	baseBranch: string;
	headBranch: string;
	commitMessages: string[];
	base: string;
	head: string;
};

export class NoAccessError extends Error {}

export class GitHubLimitError extends Error {
	readonly resetsAt: Date;

	constructor(resetsAt: Date, options?: ErrorOptions) {
		super(`GitHub's request limit is reached until ${resetsAt.toISOString()}`, options);
		this.resetsAt = resetsAt;
	}
}

export class TooLargeToCompareError extends Error {}

export class UnreachableError extends Error {}

// GitHub asks for at least this when it doesn't say how long to wait
const SECONDARY_LIMIT_SECONDS = 60;
const NO_ACCESS_CODES: number[] = [
	HTTP_STATUS.UNAUTHORIZED,
	HTTP_STATUS.FORBIDDEN,
	HTTP_STATUS.NOT_FOUND
];

export async function findGitHubToken() {
	if (process.env.GITHUB_TOKEN) {
		return process.env.GITHUB_TOKEN;
	}
	try {
		const { stdout } = await promisify(execFile)('gh', [
			'auth',
			'token',
			'--hostname',
			'github.com'
		]);
		return stdout.trim();
	} catch {
		// gh is not installed or not signed in, and public pull requests work without it
		return undefined;
	}
}

export async function getPrDetails(link: PrLink, token?: string): Promise<PrDetails> {
	const { owner, repo, number } = link;
	const octokit = createOctokit(token);

	try {
		const { data: pr } = await octokit.rest.pulls.get({ owner, repo, pull_number: number });
		const [{ data: comparison }, commits] = await Promise.all([
			octokit.rest.repos.compareCommitsWithBasehead({
				owner,
				repo,
				basehead: `${pr.base.sha}...${pr.head.sha}`,
				per_page: 1
			}),
			octokit.paginate(octokit.rest.pulls.listCommits, {
				owner,
				repo,
				pull_number: number,
				per_page: 100
			})
		]);

		return {
			link,
			isPrivate: pr.base.repo.private,
			title: hideSecrets(pr.title),
			description: hideSecrets(pr.body ?? ''),
			baseBranch: hideSecrets(pr.base.ref),
			headBranch: hideSecrets(pr.head.ref),
			commitMessages: commits.map(({ commit }) => hideSecrets(commit.message)),
			base: comparison.merge_base_commit.sha,
			head: pr.head.sha
		};
	} catch (error) {
		throw describeError(error, link);
	}
}

// Git's id of a file at one commit, or an empty string when it isn't there
export async function getFileId(link: PrLink, commit: string, path: string, token?: string) {
	const { owner, repo } = link;
	try {
		const { data } = await createOctokit(token).rest.repos.getContent({
			owner,
			repo,
			path,
			ref: commit
		});
		return Array.isArray(data) ? '' : data.sha;
	} catch (error) {
		if (error instanceof RequestError && error.status === HTTP_STATUS.NOT_FOUND) {
			return '';
		}
		throw describeError(error, link);
	}
}

export type NewestCommit = { head: string; etag: string | null };

// Undefined when nothing changed since the answer with this ETag. GitHub doesn't count those requests
export async function getNewestCommit(
	link: PrLink,
	{ token, etag }: { token?: string; etag?: string | null }
): Promise<NewestCommit | undefined> {
	const { owner, repo, number } = link;
	try {
		const { data, headers } = await createOctokit(token).rest.pulls.get({
			owner,
			repo,
			pull_number: number,
			headers: etag ? { 'if-none-match': etag } : {}
		});
		return { head: data.head.sha, etag: headers.etag ?? null };
	} catch (error) {
		if (error instanceof RequestError && error.status === HTTP_STATUS.NOT_MODIFIED) {
			return undefined;
		}
		throw describeError(error, link);
	}
}

function createOctokit(token?: string) {
	return new Octokit({
		auth: token,
		// By default Octokit silently waits for the limit to reset, which can take an hour
		throttle: { onRateLimit: () => false, onSecondaryRateLimit: () => false }
	});
}

function describeError(error: unknown, { owner, repo, number }: PrLink) {
	if (!(error instanceof RequestError)) {
		return error;
	}
	if (!error.response) {
		return new UnreachableError('GitHub gave no answer', { cause: error });
	}
	const { headers } = error.response;
	const isUsedUp = headers['x-ratelimit-remaining'] === '0';
	const resetSeconds = Number(headers['x-ratelimit-reset']);
	if (isUsedUp && resetSeconds > 0) {
		return new GitHubLimitError(new Date(resetSeconds * 1000), { cause: error });
	}
	const waitSeconds = Number(headers['retry-after']);
	// GitHub also uses 403 for asking too fast, which has nothing to do with access
	if (
		isUsedUp ||
		waitSeconds > 0 ||
		error.status === HTTP_STATUS.TOO_MANY_REQUESTS ||
		error.message.includes('secondary rate limit')
	) {
		const seconds = waitSeconds > 0 ? waitSeconds : SECONDARY_LIMIT_SECONDS;
		return new GitHubLimitError(new Date(Date.now() + seconds * 1000), { cause: error });
	}
	if (NO_ACCESS_CODES.includes(error.status)) {
		return new NoAccessError(`GitHub answered ${error.status} for ${owner}/${repo}#${number}`, {
			cause: error
		});
	}
	// GitHub gives up on the diff of a very large pull request
	if (
		error.status === HTTP_STATUS.UNPROCESSABLE_CONTENT &&
		error.message.includes('not_available')
	) {
		return new TooLargeToCompareError(`${owner}/${repo}#${number} is too large`, { cause: error });
	}
	return error;
}
