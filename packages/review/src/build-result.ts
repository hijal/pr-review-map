import type { ChangedFile, CollectedChange, PrDetails } from '@pr-review-map/collect';
import {
	countTotals,
	ReviewResult,
	SCHEMA_VERSION,
	suggestDecision,
	type Risk
} from '@pr-review-map/core';
import type { GroupAnswer, MapAnswer, OverviewAnswer } from './answers.ts';
import type { PreparedFile } from './prepare-files.ts';
import { PROMPT_VERSION } from './prompts/index.ts';
import { getTexts } from './texts.ts';
import type { VerifiedFindings } from './verify.ts';

const MAX_TEXT = 20_000;

type ResultFile = ReviewResult['files'][number];
type Finding = ReviewResult['findings'][number];

export type BuildInput = {
	details: PrDetails;
	change: CollectedChange;
	language: string;
	prepared: PreparedFile[];
	groups: GroupAnswer[];
	overview: OverviewAnswer;
	files: ResultFile[];
	verified: VerifiedFindings;
	// Undefined when the model could not make a usable one
	map: MapAnswer | undefined;
	relatedPaths: string[];
	isSearchPartial: boolean;
	readPaths: string[];
	canUseTools: boolean;
	isReadLimitReached: boolean;
};

export function buildResult(input: BuildInput): ReviewResult {
	const { details, language, groups, overview, files, map } = input;
	const { findings, dropped } = input.verified;
	const { owner, repo, number } = details.link;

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
		verdict: { decision: suggestDecision(findings, files), ...(map ?? overview).verdict },
		totals: countTotals(files),
		files,
		layers: map ? map.layers : [],
		nodes: map ? map.nodes : [],
		edges: map ? map.edges : [],
		tour: map ? map.tour : [],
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
				...listReviewGaps(input),
				...[...groups, overview].flatMap((answer) => answer.gaps.inReview)
			])
		}
	};
	return ReviewResult.parse(shortenTexts(result));
}

type FilesInput = Pick<BuildInput, 'prepared' | 'groups' | 'language'> & { copies: ChangedFile[] };

export function buildFiles(
	{ prepared, copies, groups, language }: FilesInput,
	findings: Finding[]
) {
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

function listReviewGaps(input: BuildInput) {
	const { prepared, change, readPaths, relatedPaths, canUseTools, isReadLimitReached, language } =
		input;
	const texts = getTexts(language);
	const changed = new Set(change.files.map((file) => file.path));
	const unchanged = readPaths.filter((path) => !changed.has(path));

	const gaps = prepared.flatMap(({ file, unread }) =>
		unread ? [texts.unreadGap(file.path, texts.unread[unread])] : []
	);
	gaps.push(...input.verified.uncertain);
	if (!input.map) {
		gaps.push(texts.noMap);
	}
	if (!canUseTools) {
		gaps.push(texts.noTools);
	}
	if (unchanged.length > 0) {
		gaps.push(texts.readMore(unchanged.join(', ')));
	}
	const onlyRelated = relatedPaths.filter((path) => !readPaths.includes(path));
	if (onlyRelated.length > 0) {
		gaps.push(texts.relatedRead(onlyRelated.join(', ')));
	}
	if (input.isSearchPartial) {
		gaps.push(texts.partialSearch);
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
