import { expect, it } from 'vitest';
import type { ReviewResult } from '@pr-review-map/core';
import { highlightFindings } from './highlight.ts';

const finding: ReviewResult['findings'][number] = {
	id: 'F1',
	severity: 'low',
	type: 'upkeep',
	title: 'Title',
	detail: '',
	path: 'src/a.ts',
	line: 1,
	evidence: "const a = '<b>'; // note\nreturn 1;",
	method: 'read'
};

async function getEvidence(changes: Partial<typeof finding> = {}) {
	return (await highlightFindings([{ ...finding, ...changes }])).get('F1')?.evidence;
}

it('marks the parts of the code and keeps its text', async () => {
	const tokens = await getEvidence();
	expect(tokens?.map((token) => token.text).join('')).toBe(finding.evidence);
	expect(tokens).toContainEqual({ text: 'const', color: 'keyword' });
	expect(tokens).toContainEqual({ text: "'<b>'", color: 'string' });
	expect(tokens).toContainEqual({ text: '// note', color: 'comment' });
	expect(tokens).toContainEqual({ text: '1', color: 'constant' });
});

it('follows a comment over more than one line', async () => {
	expect(await getEvidence({ evidence: '\n/* one\ntwo */' })).toEqual([
		{ text: '\n' },
		{ text: '/* one', color: 'comment' },
		{ text: '\n' },
		{ text: 'two */', color: 'comment' }
	]);
});

it('leaves out unknown languages and very long code', async () => {
	expect(await getEvidence({ path: 'notes.unknown' })).toBeUndefined();
	expect(await getEvidence({ evidence: 'a'.repeat(3_001) })).toBeUndefined();
});
