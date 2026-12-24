import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { hideSecrets } from '@pr-review-map/core';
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

const NO_ACCESS_CODES = [401, 403, 404];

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
	const octokit = new Octokit({
		auth: token,
		// By default Octokit silently waits for the limit to reset, which can take an hour
		throttle: { onRateLimit: () => false, onSecondaryRateLimit: () => false }
	});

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
		if (!(error instanceof RequestError)) {
			throw error;
		}
		const headers = error.response?.headers;
		if (headers?.['x-ratelimit-remaining'] === '0') {
			const resetsAt = new Date(Number(headers['x-ratelimit-reset']) * 1000);
			throw new GitHubLimitError(resetsAt, { cause: error });
		}
		if (NO_ACCESS_CODES.includes(error.status)) {
			throw new NoAccessError(`GitHub answered ${error.status} for ${owner}/${repo}#${number}`, {
				cause: error
			});
		}
		throw error;
	}
}
