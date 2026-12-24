import { afterEach, expect, it, vi } from 'vitest';
import { getPrDetails, TooLargeToCompareError } from './github.ts';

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
