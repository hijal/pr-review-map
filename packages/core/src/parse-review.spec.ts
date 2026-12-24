import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseReview } from './parse-review.ts';
import { ReviewResult } from './review-result.ts';

const json = readFileSync(
	new URL('../../../examples/parcel-tracker.review.json', import.meta.url),
	'utf8'
);

function parseChanged(change: (review: ReviewResult) => void) {
	const review = ReviewResult.parse(JSON.parse(json));
	change(review);
	return parseReview(JSON.stringify(review));
}

describe('parseReview', () => {
	it('opens the example review', () => {
		expect(parseReview(json)).toMatchObject({ ok: true });
	});

	it('keeps a file name that is only a space', () => {
		const parsed = parseChanged((review) => {
			review.files.push({ ...review.files[0], path: ' ', added: 0, deleted: 0 });
			review.totals.files++;
		});
		expect(parsed.ok && parsed.review.files.at(-1)?.path).toBe(' ');
	});

	it('explains text that is not JSON', () => {
		expect(parseReview('{ nope')).toMatchObject({ ok: false, reason: 'not-json' });
	});

	it.each([
		['{"schemaVersion": 1}', 'version is 1'],
		['{}', 'version is missing']
	])('rejects the version in %s', (input, message) => {
		expect(parseReview(input)).toMatchObject({
			reason: 'unknown-version',
			issues: [{ message: expect.stringContaining(message) as string }]
		});
	});

	it.each(['null', '[]', '"text"'])('rejects %s', (input) => {
		expect(parseReview(input)).toMatchObject({ ok: false });
	});

	it.each<[string, string, (review: ReviewResult) => void]>([
		['a wrong total', 'totals.added', (r) => (r.totals.added += 1)],
		['a file listed twice', 'files[1].path', (r) => (r.files[1].path = r.files[0].path)],
		['an unknown layer', 'nodes[0].layer', (r) => (r.nodes[0].layer = 'nope')],
		['an unknown file on the map', 'nodes[0].files[0]', (r) => (r.nodes[0].files = ['nope.ts'])],
		['an arrow to nowhere', 'edges[0].to', (r) => (r.edges[0].to = 'nope')],
		['an unknown node in the tour', 'tour[0].nodes[0]', (r) => (r.tour[0].nodes = ['nope'])],
		['a finding on an unknown file', 'findings[0].path', (r) => (r.findings[0].path = 'nope.ts')],
		['a line in a deleted file', 'findings[3].line', (r) => (r.findings[3].line = 5)],
		[
			'a high finding on a lower risk file',
			'findings[2].severity',
			(r) => (r.findings[2].severity = 'high')
		],
		['a finding without evidence', 'findings[0].evidence', (r) => (r.findings[0].evidence = ' ')],
		['a huge string', 'findings[0].evidence', (r) => (r.findings[0].evidence = 'x'.repeat(2001))],
		[
			'a decision the findings contradict',
			'verdict.decision',
			(r) => (r.verdict.decision = 'approve')
		],
		['a link that is not a GitHub PR', 'pr.url', (r) => (r.pr.url = 'javascript:alert(1)')]
	])('points to %s', (_name, path, change) => {
		const result = parseChanged(change);
		expect(result).toMatchObject({ ok: false, reason: 'invalid' });
		expect(result.ok ? [] : result.issues.map((issue) => issue.path)).toContain(path);
	});
});
