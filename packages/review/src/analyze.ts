import { createHash } from 'node:crypto';
import type { CollectedChange, PrDetails } from '@pr-review-map/collect';
import type { ReviewEstimate, ReviewProgress, ReviewResult, Settings } from '@pr-review-map/core';
import { z } from 'zod';
import { createMapAnswer, GroupAnswer, OverviewAnswer, VerifierAnswer } from './answers.ts';
import { ask } from './ask.ts';
import { buildFiles, buildResult } from './build-result.ts';
import { ModelError } from './model-error.ts';
import type { Reviewer } from './model.ts';
import { describePr, escapeTags, showFiles, wrapPrContent } from './pr-content.ts';
import { groupFiles, prepareFiles, type PreparedFile } from './prepare-files.ts';
import {
	getInstructions,
	getMapInstructions,
	getMapTask,
	getVerifyTask,
	GROUP_TASK,
	LANGUAGE_NAMES,
	OVERVIEW_TASK,
	PROMPT_VERSION,
	VERIFIER_PROMPT
} from './prompts/index.ts';
import { estimateReview, needsConfirmation, raiseLimits } from './size.ts';
import { checkFindings } from './check-findings.ts';
import { findRelatedFiles, showRelated } from './related-files.ts';
import { applyVerdicts, findDisprovedGaps, groupFindings, listGaps } from './verify.ts';
import { getTexts } from './texts.ts';

export const OWNER_GUIDANCE_FILE = 'REVIEW.md';
const MAX_GUIDANCE_CHARS = 20_000;
const MAX_MAP_FILES = 500;

export type SavedSteps = {
	get: (name: string) => unknown;
	save: (name: string, output: unknown) => void;
};

export type AnalyzeOptions = {
	details: PrDetails;
	change: CollectedChange;
	language: string;
	settings: Settings;
	analyzer: Reviewer;
	verifier: Reviewer;
	isSizeConfirmed: boolean;
	steps: SavedSteps;
	getUsage: () => { requests: number; tokens: number };
	// No AI request is sent before this ends
	onEstimate: (estimate: ReviewEstimate) => void | Promise<void>;
	onProgress: (progress: ReviewProgress) => void;
};

export async function analyzeChange(options: AnalyzeOptions): Promise<ReviewResult> {
	const { details, change, language, settings, analyzer, verifier, steps, onProgress } = options;
	const { prepared, copies } = await prepareFiles(change);
	const related = await findRelatedFiles(prepared, change);
	const groups = groupFiles(prepared).map((files) => ({
		files,
		related: showRelated(files, related)
	}));

	const estimate = estimateReview({
		files: change.files,
		groups: groups.map((group) => group.files),
		relatedChars: groups.reduce((sum, group) => sum + group.related.text.length, 0),
		settings,
		analyzer,
		verifier
	});
	await options.onEstimate(estimate);
	if (!options.isSizeConfirmed && needsConfirmation(estimate, settings)) {
		throw new ModelError('too-large', 'The review needs more than the limits allow');
	}

	const checkBudget = createBudgetCheck(options, estimate);
	const createAsker = ({ model, canUseTools }: Reviewer) => ({
		model,
		checkBudget,
		fileReader: canUseTools
			? { readFile: change.readFile, maxReads: settings.limits.fileReads }
			: undefined
	});
	const analyze = {
		...createAsker(analyzer),
		instructions: getInstructions(language, await readOwnerGuidance(change))
	};
	const prText = describePr(details, change.files);

	const total = groups.length + 1;
	const results: SavedAnswer<typeof GroupAnswer>[] = [];
	for (const { files, related } of groups) {
		onProgress({ step: 'analyze', done: results.length, total });
		const question = `${GROUP_TASK}\n\n${wrapPrContent(`${prText}\n\n${showFiles(files)}${related.text}`)}`;
		results.push(
			await runStep(steps, nameGroup(files), GroupAnswer, () =>
				ask({ ...analyze, question, schema: GroupAnswer })
			)
		);
	}

	onProgress({ step: 'analyze', done: results.length, total });
	const reviews = escapeTags(JSON.stringify(results.map((result) => result.answer)));
	const overview = await runStep(steps, `overview:${PROMPT_VERSION}`, OverviewAnswer, () =>
		ask({
			...analyze,
			question: `${OVERVIEW_TASK}\n\n${wrapPrContent(prText)}\n<groups>${reviews}</groups>`,
			schema: OverviewAnswer
		})
	);
	const answers = [...results, overview];

	const { findings, dropped } = await checkFindings(
		answers.flatMap((result) => result.answer.findings),
		change,
		language
	);
	const gaps = {
		inPr: answers.flatMap((result) => result.answer.gaps.inPr),
		inReview: answers.flatMap((result) => result.answer.gaps.inReview)
	};
	const listedGaps = listGaps(gaps);
	const gapsText = escapeTags(JSON.stringify(listedGaps));
	const checks: SavedAnswer<typeof VerifierAnswer>[] = [];
	const batches = groupFindings(findings, { prepared, copies });
	for (const batch of batches) {
		onProgress({ step: 'verify', done: checks.length, total: batches.length });
		const listed = escapeTags(JSON.stringify(batch.findings));
		const shown = `${prText}\n\n${showFiles(batch.files)}${showRelated(batch.files, related).text}`;
		checks.push(
			await runStep(
				steps,
				`verify:${PROMPT_VERSION}:${hash(listed + gapsText)}`,
				VerifierAnswer,
				() =>
					ask({
						...createAsker(verifier),
						instructions: VERIFIER_PROMPT,
						question: `${getVerifyTask(LANGUAGE_NAMES[language])}\n\n${wrapPrContent(shown)}\n<findings>${listed}</findings>\n<gaps>${gapsText}</gaps>`,
						schema: VerifierAnswer
					})
			)
		);
	}
	const verified = applyVerdicts(
		findings,
		checks.flatMap((check) => check.answer.findings),
		language
	);
	const disproved = findDisprovedGaps(
		listedGaps,
		checks.map((check) => check.answer)
	);
	const isOpen = (gap: string) => !disproved.includes(gap);

	onProgress({ step: 'map', done: 0, total: 1 });
	const groupAnswers = results.map((result) => result.answer);
	const files = buildFiles({ prepared, copies, groups: groupAnswers, language }, verified.findings);
	const map = await makeMap(options, checkBudget, {
		title: details.title,
		files: files
			.slice(0, MAX_MAP_FILES)
			.map(({ path, status, risk, summary, reason, identicalTo }) => ({
				path,
				status,
				risk,
				summary,
				reason,
				identicalTo
			})),
		findings: verified.findings.map(({ title, detail, path, line, severity }) => ({
			title,
			detail,
			path,
			line,
			severity
		})),
		connections: groupAnswers.map((answer) => answer.connections)
	});

	const all = [...answers, ...checks];
	return buildResult({
		details,
		change,
		language,
		prepared,
		groups: groupAnswers,
		overview: overview.answer,
		files,
		verified: {
			...verified,
			dropped: [
				...dropped,
				...verified.dropped,
				...disproved.map((title) => ({ title, reason: getTexts(language).disprovedGap }))
			]
		},
		gaps: { inPr: gaps.inPr.filter(isOpen), inReview: gaps.inReview.filter(isOpen) },
		map,
		relatedPaths: [...new Set(groups.flatMap((group) => group.related.paths))],
		isSearchPartial: related.uses.isPartial,
		readPaths: [...new Set(all.flatMap((result) => result.readPaths))],
		canUseTools: analyzer.canUseTools && verifier.canUseTools,
		isReadLimitReached: all.some((result) => result.isReadLimitReached)
	});
}

type MapInput = {
	title: string;
	files: Partial<ReviewResult['files'][number]>[];
	findings: Partial<ReviewResult['findings'][number]>[];
	connections: string[];
};

// A review is still useful without a map, so an unusable one doesn't stop it
async function makeMap(
	{ change, language, analyzer, steps }: AnalyzeOptions,
	checkBudget: () => void,
	review: MapInput
) {
	const schema = createMapAnswer(change.files.map((file) => file.path));
	const text = escapeTags(JSON.stringify(review));
	try {
		const { answer } = await runStep(steps, `map:${PROMPT_VERSION}:${hash(text)}`, schema, () =>
			ask({
				model: analyzer.model,
				checkBudget,
				instructions: getMapInstructions(language),
				question: `${getMapTask(LANGUAGE_NAMES[language])}\n\n<review>${text}</review>`,
				schema
			})
		);
		return answer;
	} catch (error) {
		if (error instanceof ModelError && error.problem === 'bad-answer') {
			return undefined;
		}
		throw error;
	}
}

const savedAnswer = z.object({
	answer: z.unknown(),
	readPaths: z.array(z.string()),
	isReadLimitReached: z.boolean()
});

type SavedAnswer<T extends z.ZodType> = {
	answer: z.infer<T>;
	readPaths: string[];
	isReadLimitReached: boolean;
};

async function runStep<T extends z.ZodType>(
	steps: SavedSteps,
	name: string,
	schema: T,
	run: () => Promise<SavedAnswer<T>>
): Promise<SavedAnswer<T>> {
	const saved = steps.get(name);
	if (saved !== undefined) {
		const { answer, ...rest } = savedAnswer.parse(saved);
		return { ...rest, answer: schema.parse(answer) };
	}
	const output = await run();
	steps.save(name, output);
	return output;
}

function nameGroup(group: PreparedFile[]) {
	return `group:${PROMPT_VERSION}:${hash(JSON.stringify(group.map(({ file }) => file.path)))}`;
}

function hash(text: string) {
	return createHash('sha256').update(text).digest('hex');
}

// From the base side, so a pull request can't change its own review rules
async function readOwnerGuidance({ readBaseFile }: CollectedChange) {
	const content = await readBaseFile(OWNER_GUIDANCE_FILE);
	return content.kind === 'text' ? escapeTags(content.text.slice(0, MAX_GUIDANCE_CHARS)) : '';
}

function createBudgetCheck(
	{ settings, isSizeConfirmed, getUsage }: AnalyzeOptions,
	estimate: ReviewEstimate
) {
	const limits = isSizeConfirmed ? raiseLimits(settings.limits, estimate) : settings.limits;
	// Every time I continue, the raised limits start again, or the review would stop at once
	const before = isSizeConfirmed ? getUsage() : { requests: 0, tokens: 0 };
	const endsAt = Date.now() + limits.minutes * 60_000;
	return () => {
		const used = getUsage();
		if (
			used.requests - before.requests >= limits.requests ||
			used.tokens - before.tokens >= limits.tokens ||
			Date.now() > endsAt
		) {
			throw new ModelError('too-large', 'The review reached one of its limits');
		}
	};
}
