import { describe, expect, it } from 'vitest';
import { exportFileName } from './export-file.ts';

describe('exportFileName', () => {
	it('builds a clean filename from repo and PR number', () => {
		expect(exportFileName({ repo: 'acme/parcel-tracker', number: 42 })).toBe(
			'acme-parcel-tracker-pr-42.review.json'
		);
	});

	it('leaves out the PR number when there is none', () => {
		expect(exportFileName({ repo: 'acme/app', number: null })).toBe('acme-app.review.json');
	});

	it('strips unsafe characters from repo names', () => {
		expect(exportFileName({ repo: '../bad"\r\n/name', number: 7 })).toBe(
			'bad-name-pr-7.review.json'
		);
		expect(exportFileName({ repo: '///', number: null })).toBe('review.review.json');
	});
});
