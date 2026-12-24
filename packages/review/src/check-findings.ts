import type { CollectedChange, ReadFile } from '@pr-review-map/collect';
import type { ReviewResult } from '@pr-review-map/core';
import type { AnswerFinding } from './answers.ts';
import { locateEvidence } from './check-evidence.ts';
import { getTexts } from './texts.ts';

const MAX_EVIDENCE = 2_000;

type Finding = ReviewResult['findings'][number];

export async function checkFindings(
	answers: AnswerFinding[],
	{ files, readFile, readBaseFile }: CollectedChange,
	language: string
) {
	const texts = getTexts(language);
	const findings: Finding[] = [];
	const dropped: ReviewResult['dropped'] = [];
	for (const answer of answers) {
		const file = files.find((item) => item.path === answer.path);
		if (!file) {
			dropped.push({ title: answer.title, reason: texts.unknownFile });
			continue;
		}
		const line = locateEvidence(answer, {
			headText: file.status === 'deleted' ? '' : await readText(readFile, file.path),
			baseText:
				file.status === 'added' ? '' : await readText(readBaseFile, file.oldPath ?? file.path)
		});
		if (line === undefined) {
			dropped.push({ title: answer.title, reason: texts.badEvidence });
			continue;
		}
		// The last pass sometimes repeats what a group already found
		if (
			findings.some(
				(item) =>
					item.path === answer.path && item.line === line && item.evidence === answer.evidence
			)
		) {
			continue;
		}
		const { fix, evidence, ...rest } = answer;
		findings.push({
			...rest,
			id: `F${findings.length + 1}`,
			line,
			evidence: evidence.slice(0, MAX_EVIDENCE),
			method: 'read',
			...(fix && { fix })
		});
	}
	return { findings, dropped };
}

async function readText(read: ReadFile, path: string) {
	const content = await read(path);
	return 'text' in content ? content.text : '';
}
