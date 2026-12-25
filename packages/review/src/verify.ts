import type { ChangedFile } from '@pr-review-map/collect';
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
export function groupFindings(
	findings: Finding[],
	{ prepared, copies }: { prepared: PreparedFile[]; copies: ChangedFile[] }
) {
	const paths = new Set(findings.map((finding) => finding.path));
	// A copy has no text of its own, so it is shown with the text of its original
	const copied = copies.flatMap((copy) =>
		prepared
			.filter(({ file }) => file.path === copy.identicalTo)
			.map((original) => ({ ...original, file: copy }))
	);
	const shown = [...prepared, ...copied].filter(({ file }) => paths.has(file.path));
	return groupFiles(shown).map((files) => ({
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

export type AnswerGaps = ReviewResult['gaps'];

type ListedGap = { id: string; text: string };

export function listGaps({ inPr, inReview }: AnswerGaps): ListedGap[] {
	return [...new Set([...inPr, ...inReview])].map((text, index) => ({ id: `G${index + 1}`, text }));
}

// Only a check that dropped a finding can also rule out a gap
export function findDisprovedGaps(gaps: ListedGap[], checks: VerifierAnswer[]) {
	const ids = new Set(
		checks
			.filter((check) => check.findings.some((finding) => finding.verdict === 'dropped'))
			.flatMap((check) => check.disprovedGaps)
	);
	return gaps.filter((gap) => ids.has(gap.id)).map((gap) => gap.text);
}
