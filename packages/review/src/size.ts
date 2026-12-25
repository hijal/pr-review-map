import { GEMINI, isFreeModel, type ReviewEstimate, type Settings } from '@pr-review-map/core';
import type { Reviewer } from './model.ts';
import type { PreparedFile } from './prepare-files.ts';
import { getGeminiCost } from './prices.ts';

const CHARS_PER_TOKEN = 3;
const INSTRUCTION_TOKENS = 3_000;
const ANSWER_TOKENS = 5_000;
const CONFIRMED_FACTOR = 2;

type SizeInput = {
	files: { added: number; deleted: number }[];
	groups: PreparedFile[][];
	settings: Settings;
	relatedChars: number;
	analyzer: Reviewer;
	verifier: Reviewer;
};

// Requests are for every allowed file-reader call and findings in every group, but no repeated answers
export function estimateReview(input: SizeInput): ReviewEstimate {
	const { files, groups, settings, relatedChars, analyzer, verifier } = input;
	const { limits } = settings;
	const lines = files.reduce((sum, file) => sum + file.added + file.deleted, 0);
	const chars = groups.flat().reduce((sum, { text }) => sum + text.length, relatedChars);
	const readTokens = Math.ceil(chars / CHARS_PER_TOKEN);
	// Every group, then how they connect, then the map
	const steps = groups.length + 2;
	const analyzing = {
		input: readTokens + steps * INSTRUCTION_TOKENS,
		output: steps * ANSWER_TOKENS
	};
	const verifying = {
		input: readTokens + groups.length * INSTRUCTION_TOKENS,
		output: groups.length * ANSWER_TOKENS
	};
	const costs = [
		getCost(analyzer.model, settings, analyzing),
		getCost(verifier.model, settings, verifying)
	];
	const countReads = ({ canUseTools }: Reviewer) => (canUseTools ? limits.fileReads : 0);
	return {
		files: files.length,
		lines,
		requests:
			steps + (steps - 1) * countReads(analyzer) + groups.length * (1 + countReads(verifier)),
		tokens: analyzing.input + analyzing.output + verifying.input + verifying.output,
		cost: costs.reduce((sum, cost) => (sum === null || cost === null ? null : sum + cost), 0),
		isLarge: files.length > limits.largeFiles || lines > limits.largeLines
	};
}

export function needsConfirmation(estimate: ReviewEstimate, { limits }: Settings) {
	return (
		estimate.files > limits.maxFiles ||
		estimate.lines > limits.maxLines ||
		estimate.requests > limits.requests ||
		estimate.tokens > limits.tokens
	);
}

function getCost(
	model: Reviewer['model'],
	settings: Settings,
	{ input, output }: { input: number; output: number }
) {
	if (isFreeModel(model, settings)) {
		return 0;
	}
	return model.provider === GEMINI ? getGeminiCost(model.model, input, output) : null;
}

// A review that I let continue still stops when it needs far more than expected
export function raiseLimits(
	{ requests, tokens, minutes }: Settings['limits'],
	estimate: ReviewEstimate
) {
	return {
		requests: Math.max(requests, estimate.requests * CONFIRMED_FACTOR),
		tokens: Math.max(tokens, estimate.tokens * CONFIRMED_FACTOR),
		minutes: minutes * CONFIRMED_FACTOR
	};
}
