const GITHUB_REPO = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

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
