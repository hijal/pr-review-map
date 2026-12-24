import type { ReviewResult } from '@pr-review-map/core';
import type { VerifierAnswer } from './answers.ts';
import { groupFiles, type PreparedFile } from './prepare-files.ts';
import { getTexts } from './texts.ts';

type Finding = ReviewResult['findings'][number];

export type VerifiedFindings = {
	findings: Finding[];
	dropped: ReviewResult['dropped'];
	uncertain: string[];
};

// The same grouping as for reading, so one request is usually enough for all findings
export function groupFindings(findings: Finding[], prepared: PreparedFile[]) {
	const paths = new Set(findings.map((finding) => finding.path));
	return groupFiles(prepared.filter(({ file }) => paths.has(file.path))).map((files) => ({
		files,
		findings: findings.filter((finding) => files.some(({ file }) => file.path === finding.path))
	}));
}

export function applyVerdicts(
	findings: Finding[],
	verdicts: VerifierAnswer['findings'],
	language: string
): VerifiedFindings {
	const texts = getTexts(language);
	const byId = new Map(verdicts.map((verdict) => [verdict.id, verdict]));
	const result: VerifiedFindings = { findings: [], dropped: [], uncertain: [] };
	for (const finding of findings) {
		const verdict = byId.get(finding.id);
		if (verdict?.verdict === 'confirmed') {
			result.findings.push({ ...finding, severity: verdict.severity });
		} else if (verdict?.verdict === 'dropped') {
			result.dropped.push({ title: finding.title, reason: verdict.reason });
		} else {
			const reason = verdict ? verdict.reason : texts.noVerdict;
			result.uncertain.push(texts.uncertain(finding.title, finding.path, reason));
		}
	}
	return result;
}
