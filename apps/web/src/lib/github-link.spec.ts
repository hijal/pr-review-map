import type { ReviewResult } from '@pr-review-map/core';
import { describe, expect, it } from 'vitest';
import { githubFilePath } from './github-link.ts';

const pr: ReviewResult['pr'] = {
	url: 'https://github.com/acme/app/pull/12',
	repo: 'acme/app',
	number: 12,
	title: 'Fix upload',
	base: '1111111111111111111111111111111111111111',
	head: '2222222222222222222222222222222222222222'
};

describe('githubFilePath', () => {
	it('links to the head commit and line', () => {
		expect(githubFilePath(pr, 'src/save photo.ts', { line: 23 })).toBe(
			`acme/app/blob/${pr.head}/src/save%20photo.ts#L23`
		);
	});

	it('links to the base commit for deleted files without a line anchor', () => {
		expect(githubFilePath(pr, 'src/old.ts', { line: 10, isDeleted: true })).toBe(
			`acme/app/blob/${pr.base}/src/old.ts`
		);
	});

	it('returns undefined when the review has no GitHub PR url', () => {
		expect(githubFilePath({ ...pr, url: null }, 'src/save.ts', { line: 5 })).toBeUndefined();
	});
});
