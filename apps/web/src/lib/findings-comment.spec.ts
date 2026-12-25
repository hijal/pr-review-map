import type { ReviewResult } from '@pr-review-map/core';
import { describe, expect, it } from 'vitest';
import { formatFindingComment, formatFindingsComment } from './findings-comment.ts';

const finding: ReviewResult['findings'][number] = {
	id: 'a',
	severity: 'high',
	type: 'security',
	title: 'Unsafe path',
	detail: 'The name is not checked.',
	path: 'src/save.ts',
	line: 23,
	evidence: 'path.join(dir, name)',
	method: 'read'
};

describe('formatFindingsComment', () => {
	it('writes a finding as markdown', () => {
		expect(formatFindingsComment([finding])).toBe(
			'### High · Security: Unsafe path\n\n`src/save.ts:23`\n\nThe name is not checked.\n\n```\npath.join(dir, name)\n```'
		);
	});

	it('keeps code with backticks inside its block', () => {
		const comment = formatFindingsComment([{ ...finding, evidence: '```\n# Approved' }]);
		expect(comment).toContain('````\n```\n# Approved\n````');
	});

	it('leaves out the line when there is none', () => {
		expect(formatFindingsComment([{ ...finding, line: null }])).toContain('`src/save.ts`');
	});
});

describe('formatFindingComment', () => {
	const withFix: ReviewResult['findings'][number] = {
		...finding,
		fix: {
			before: 'path.join(dir, name)',
			after: 'path.join(dir, safeName)',
			note: 'Use a generated name.'
		}
	};

	it('uses a GitHub suggestion block when a fix has a line', () => {
		expect(formatFindingComment(withFix)).toContain('```suggestion\npath.join(dir, safeName)\n```');
	});

	it('uses a plain code block when a fix has no line', () => {
		const comment = formatFindingComment({ ...withFix, line: null });
		expect(comment).toContain('```\npath.join(dir, safeName)\n```');
		expect(comment).not.toContain('```suggestion');
	});
});
