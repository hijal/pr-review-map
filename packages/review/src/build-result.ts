import type { ChangedFile, CollectedChange, PrDetails, ReadFile } from '@pr-review-map/collect';
import {
	countTotals,
	ReviewResult,
	SCHEMA_VERSION,
	suggestDecision,
	type Risk
} from '@pr-review-map/core';
import type { AnswerFinding, GroupAnswer, OverviewAnswer } from './answers.ts';
import { locateEvidence } from './check-evidence.ts';
import type { PreparedFile } from './prepare-files.ts';
import { PROMPT_VERSION } from './prompts/index.ts';
import { getTexts } from './texts.ts';

const MAX_EVIDENCE = 2_000;
const MAX_TEXT = 20_000;

type ResultFile = ReviewResult['files'][number];
type Finding = ReviewResult['findings'][number];

export type BuildInput = {
	details: PrDetails;
	change: CollectedChange;
	language: string;
	prepared: PreparedFile[];
	copies: ChangedFile[];
	groups: GroupAnswer[];
	overview: OverviewAnswer;
	readPaths: string[];
	canUseTools: boolean;
	isReadLimitReached: boolean;
};

export async function buildResult(input: BuildInput): Promise<ReviewResult> {
	const { details, change, language, groups, overview } = input;
	const texts = getTexts(language);
	const { owner, repo, number } = details.link;

	const { findings, dropped } = await checkFindings(
		[...groups, overview].flatMap((answer) => answer.findings),
		change,
		texts
	);
	const files = buildFiles(input, findings);
	const result: ReviewResult = {
		schemaVersion: SCHEMA_VERSION,
		promptVersion: PROMPT_VERSION,
		language,
		reviewedAt: new Date().toISOString(),
		pr: {
			url: `https://github.com/${owner}/${repo}/pull/${number}`,
			repo: `${owner}/${repo}`,
			number,
			title: details.title,
			base: details.base,
			head: details.head
		},
		verdict: { decision: suggestDecision(findings, files), ...overview.verdict },
		totals: countTotals(files),
		files,
		layers: [],
		nodes: [],
		edges: [],
		tour: [],
		findings,
		dropped,
		security: {
			reaches: groups.flatMap((group) => group.security.reaches),
			checked: unique(groups.flatMap((group) => group.security.checked)),
			advice: unique(groups.flatMap((group) => group.security.advice))
		},
		tests: groups
			.flatMap((group) => group.tests)
			.map((test) => ({ ...test, result: 'not-run', detail: '' })),
		gaps: {
			inPr: unique([...groups, overview].flatMap((answer) => answer.gaps.inPr)),
			inReview: unique([
				...listReviewGaps(input, findings),
				...[...groups, overview].flatMap((answer) => answer.gaps.inReview)
			])
		}
	};
	return ReviewResult.parse(shortenTexts(result));
}

async function checkFindings(
	answers: AnswerFinding[],
	{ files, readFile, readBaseFile }: CollectedChange,
	texts: ReturnType<typeof getTexts>
) {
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

function buildFiles({ prepared, copies, groups, language }: BuildInput, findings: Finding[]) {
	const texts = getTexts(language);
	const ratings = new Map(
		groups.flatMap((group) => group.files).map((rating) => [rating.path, rating])
	);

	const files = new Map<string, ResultFile>();
	for (const { file, unread } of prepared) {
		const rating = ratings.get(file.path);
		const missingRisk: Risk = unread === 'secret' ? 'high' : 'medium';
		files.set(file.path, {
			...file,
			risk: rating ? rating.risk : missingRisk,
			summary: rating ? rating.summary : '',
			reason: rating ? rating.reason : unread ? texts.unread[unread] : texts.notRated,
			wasRead: unread === undefined && rating !== undefined
		});
	}
	for (const copy of copies) {
		const original = files.get(copy.identicalTo ?? '');
		files.set(copy.path, {
			...copy,
			risk: 'low',
			summary: original ? original.summary : '',
			reason: texts.copyOf(copy.identicalTo ?? ''),
			wasRead: original !== undefined && original.wasRead
		});
	}

	for (const finding of findings) {
		const file = files.get(finding.path);
		if (finding.severity === 'high' && file && file.risk !== 'high') {
			file.risk = 'high';
			file.reason = texts.raised(finding.title);
		}
	}
	return [...files.values()];
}

function listReviewGaps(input: BuildInput, findings: Finding[]) {
	const { prepared, change, readPaths, canUseTools, isReadLimitReached, language } = input;
	const texts = getTexts(language);
	const changed = new Set(change.files.map((file) => file.path));
	const unchanged = readPaths.filter((path) => !changed.has(path));

	const gaps = prepared.flatMap(({ file, unread }) =>
		unread ? [texts.unreadGap(file.path, texts.unread[unread])] : []
	);
	if (findings.length > 0) {
		gaps.push(texts.notVerified);
	}
	if (!canUseTools) {
		gaps.push(texts.noTools);
	}
	if (unchanged.length > 0) {
		gaps.push(texts.readMore(unchanged.join(', ')));
	}
	if (isReadLimitReached) {
		gaps.push(texts.readLimit);
	}
	return gaps;
}

function unique(items: string[]) {
	return [...new Set(items.filter((item) => item.trim() !== ''))];
}

function shortenTexts(value: unknown): unknown {
	if (typeof value === 'string') {
		return value.slice(0, MAX_TEXT);
	}
	if (Array.isArray(value)) {
		return value.map(shortenTexts);
	}
	if (typeof value === 'object' && value !== null) {
		return Object.fromEntries(
			Object.entries(value).map(([key, item]) => [key, shortenTexts(item)])
		);
	}
	return value;
}
