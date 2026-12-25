import { afterEach, expect, it, vi } from 'vitest';
import { getPrDetails, GitHubLimitError, TooLargeToCompareError } from './github.ts';

afterEach(() => {
	vi.unstubAllGlobals();
});

it('says when GitHub cannot compare a very large pull request', async () => {
	vi.stubGlobal('fetch', (url: string) => {
		if (url.includes('/compare/')) {
			const errors = [{ resource: 'Comparison', field: 'diff', code: 'not_available' }];
			return Promise.resolve(Response.json({ message: 'Server Error', errors }, { status: 422 }));
		}
		const pr = { base: { sha: 'a' }, head: { sha: 'b' } };
		return Promise.resolve(Response.json(url.includes('/commits') ? [] : pr));
	});

	const link = { owner: 'owner', repo: 'repo', number: 1 };
	await expect(getPrDetails(link)).rejects.toBeInstanceOf(TooLargeToCompareError);
});

it('does not mistake asking too fast for missing access', async () => {
	const body = { message: 'You have exceeded a secondary rate limit' };
	vi.stubGlobal('fetch', () => Promise.resolve(Response.json(body, { status: 403 })));
	const link = { owner: 'owner', repo: 'repo', number: 1 };
	await expect(getPrDetails(link)).rejects.toBeInstanceOf(GitHubLimitError);
});

it('waits a minute when GitHub does not say when the limit resets', async () => {
	vi.stubGlobal('fetch', () =>
		Promise.resolve(Response.json({}, { status: 403, headers: { 'x-ratelimit-remaining': '0' } }))
	);
	const link = { owner: 'owner', repo: 'repo', number: 1 };
	await expect(getPrDetails(link)).rejects.toSatisfy(
		(error) => error instanceof GitHubLimitError && error.resetsAt.getTime() > Date.now()
	);
});
