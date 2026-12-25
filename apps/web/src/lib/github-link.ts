import type { ReviewResult } from '@pr-review-map/core';

const GITHUB_REPO = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const COMMIT_ID = /^[0-9a-f]{40}$/;

export function githubRepoPath(review: { repo: string; source: string }) {
	if (review.source === 'example' || !GITHUB_REPO.test(review.repo)) {
		return undefined;
	}
	return review.repo;
}

export function githubPullRequestPath(review: {
	repo: string;
	number: number | null;
	source: string;
}) {
	const repoPath = githubRepoPath(review);
	if (!repoPath || review.number === null) {
		return undefined;
	}
	return `${repoPath}/pull/${review.number}`;
}

export function githubFilePath(
	pr: ReviewResult['pr'],
	filePath: string,
	{ line = null, isDeleted = false }: { line?: number | null; isDeleted?: boolean } = {}
) {
	const commit = isDeleted ? pr.base : pr.head;
	if (!pr.url || !GITHUB_REPO.test(pr.repo) || !COMMIT_ID.test(commit)) {
		return undefined;
	}
	const encoded = filePath.split('/').map(encodeURIComponent).join('/');
	const hash = !isDeleted && line !== null ? `#L${line}` : '';
	return `${pr.repo}/blob/${commit}/${encoded}${hash}`;
}
