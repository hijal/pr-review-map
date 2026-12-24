import { createHash } from 'node:crypto';
import type { CollectedChange, PrDetails } from '@pr-review-map/collect';
import type { ReviewEstimate, ReviewResult, Settings } from '@pr-review-map/core';
import { z } from 'zod';
import { GroupAnswer, OverviewAnswer } from './answers.ts';
import { ask } from './ask.ts';
import { buildResult } from './build-result.ts';
import { ModelError } from './model-error.ts';
import type { ReviewModel } from './model.ts';
import { describePr, escapeTags, showFiles, wrapPrContent } from './pr-content.ts';
import { groupFiles, prepareFiles, type PreparedFile } from './prepare-files.ts';
import { getInstructions, GROUP_TASK, OVERVIEW_TASK, PROMPT_VERSION } from './prompts/index.ts';
import { estimateReview, needsConfirmation } from './size.ts';

const OWNER_GUIDANCE_FILE = 'REVIEW.md';
const MAX_GUIDANCE_CHARS = 20_000;

export type SavedSteps = {
	get: (name: string) => unknown;
	save: (name: string, output: unknown) => void;
};

export type AnalyzeOptions = {
	details: PrDetails;
	change: CollectedChange;
	language: string;
	settings: Settings;
	model: ReviewModel;
	canUseTools: boolean;
	isSizeConfirmed: boolean;
	steps: SavedSteps;
	getUsage: () => { requests: number; tokens: number };
	onEstimate: (estimate: ReviewEstimate) => void;
};

export async function analyzeChange(options: AnalyzeOptions): Promise<ReviewResult> {
	const { details, change, language, settings, model, canUseTools, steps } = options;
	const { prepared, copies } = await prepareFiles(change);
	const groups = groupFiles(prepared);

	const estimate = estimateReview({ files: change.files, groups, settings, model, canUseTools });
	options.onEstimate(estimate);
	if (!options.isSizeConfirmed && needsConfirmation(estimate, settings)) {
		throw new ModelError('too-large', 'The review needs more than the limits allow');
	}

	const shared = {
		model,
		instructions: getInstructions(language, await readOwnerGuidance(change)),
		fileReader: canUseTools
			? { readFile: change.readFile, maxReads: settings.limits.fileReads }
			: undefined,
		checkBudget: createBudgetCheck(options)
	};
	const prText = describePr(details, change.files);

	const results: SavedAnswer<typeof GroupAnswer>[] = [];
	for (const group of groups) {
		const question = `${GROUP_TASK}\n\n${wrapPrContent(`${prText}\n\n${showFiles(group)}`)}`;
		results.push(
			await runStep(steps, nameGroup(group), GroupAnswer, () =>
				ask({ ...shared, question, schema: GroupAnswer })
			)
		);
	}

	const reviews = escapeTags(JSON.stringify(results.map((result) => result.answer)));
	const overview = await runStep(steps, `overview:${PROMPT_VERSION}`, OverviewAnswer, () =>
		ask({
			...shared,
			question: `${OVERVIEW_TASK}\n\n${wrapPrContent(prText)}\n<groups>${reviews}</groups>`,
			schema: OverviewAnswer
		})
	);

	const all = [...results, overview];
	return buildResult({
		details,
		change,
		language,
		prepared,
		copies,
		groups: results.map((result) => result.answer),
		overview: overview.answer,
		readPaths: [...new Set(all.flatMap((result) => result.readPaths))],
		canUseTools,
		isReadLimitReached: canUseTools && all.some((result) => result.isReadLimitReached)
	});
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
	const paths = JSON.stringify(group.map(({ file }) => file.path));
	return `group:${PROMPT_VERSION}:${createHash('sha256').update(paths).digest('hex')}`;
}

// From the base side, so a pull request can't change its own review rules
async function readOwnerGuidance({ readBaseFile }: CollectedChange) {
	const content = await readBaseFile(OWNER_GUIDANCE_FILE);
	return content.kind === 'text' ? escapeTags(content.text.slice(0, MAX_GUIDANCE_CHARS)) : '';
}

function createBudgetCheck({ settings, isSizeConfirmed, getUsage }: AnalyzeOptions) {
	const { limits } = settings;
	const endsAt = Date.now() + limits.minutes * 60_000;
	return () => {
		const used = getUsage();
		if (
			!isSizeConfirmed &&
			(used.requests >= limits.requests || used.tokens >= limits.tokens || Date.now() > endsAt)
		) {
			throw new ModelError('too-large', 'The review reached one of its limits');
		}
	};
}
