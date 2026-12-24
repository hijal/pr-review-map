import type { ReviewResult } from '@pr-review-map/core';
import { m } from '#lib/paraglide/messages.js';
import { severityLabels, typeLabels } from '#lib/review-labels.ts';

type Finding = ReviewResult['findings'][number];

export function formatFindingsComment(findings: Finding[]) {
	return findings.map(formatFinding).join('\n\n');
}

export function formatLocation({ path, line }: Finding) {
	return line === null ? path : `${path}:${line}`;
}

function formatFinding(finding: Finding) {
	const parts = [
		`### ${severityLabels[finding.severity]()} · ${typeLabels[finding.type]()}: ${finding.title}`,
		codeSpan(formatLocation(finding)),
		finding.detail,
		codeBlock(finding.evidence)
	];
	if (finding.fix) {
		parts.push(`**${m.fix_title()}:** ${finding.fix.note}`, codeBlock(finding.fix.after));
	}
	return parts.join('\n\n');
}

function codeSpan(text: string) {
	const ticks = '`'.repeat(longestTickRun(text) + 1);
	return `${ticks}${text}${ticks}`;
}

function codeBlock(code: string) {
	const fence = '`'.repeat(Math.max(3, longestTickRun(code) + 1));
	return `${fence}\n${code}\n${fence}`;
}

function longestTickRun(text: string) {
	return Math.max(0, ...Array.from(text.matchAll(/`+/g), ([run]) => run.length));
}
