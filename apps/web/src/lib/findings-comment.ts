import type { ReviewResult } from '@pr-review-map/core';
import { m } from '#lib/paraglide/messages.js';
import { severityLabels, typeLabels } from '#lib/review-labels.ts';

type Finding = ReviewResult['findings'][number];

export function formatFindingsComment(findings: Finding[]) {
	return findings.map((finding) => formatFinding(finding, false)).join('\n\n');
}

export function formatFindingComment(finding: Finding) {
	return formatFinding(finding, canSuggest(finding));
}

export function formatLocation({ path, line }: Finding) {
	return line === null ? path : `${path}:${line}`;
}

function formatFinding(finding: Finding, useSuggestion: boolean) {
	const parts = [
		`### ${severityLabels[finding.severity]()} · ${typeLabels[finding.type]()}: ${finding.title}`,
		codeSpan(formatLocation(finding)),
		finding.detail,
		codeBlock(finding.evidence)
	];
	if (finding.fix) {
		parts.push(
			`**${m.fix_title()}:** ${finding.fix.note}`,
			codeBlock(finding.fix.after, useSuggestion ? 'suggestion' : '')
		);
	}
	return parts.join('\n\n');
}

function codeSpan(text: string) {
	const ticks = '`'.repeat(longestTickRun(text) + 1);
	return `${ticks}${text}${ticks}`;
}

function codeBlock(code: string, info = '') {
	const fence = '`'.repeat(Math.max(3, longestTickRun(code) + 1));
	return `${fence}${info}\n${code}\n${fence}`;
}

function longestTickRun(text: string) {
	return Math.max(0, ...Array.from(text.matchAll(/`+/g), ([run]) => run.length));
}

// GitHub replaces only the line with the comment, so the fix must be about exactly that line
function canSuggest({ line, evidence, fix }: Finding) {
	const code = evidence.trim();
	return line !== null && !code.includes('\n') && fix?.before.trim() === code;
}
