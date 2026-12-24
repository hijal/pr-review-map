import { GEMINI, isFreeModel, type ReviewEstimate, type Settings } from '@pr-review-map/core';
import type { ReviewModel } from './model.ts';
import type { PreparedFile } from './prepare-files.ts';
import { getGeminiCost } from './prices.ts';

const CHARS_PER_TOKEN = 3;
const INSTRUCTION_TOKENS = 3_000;
const ANSWER_TOKENS = 5_000;

type SizeInput = {
	files: { added: number; deleted: number }[];
	groups: PreparedFile[][];
	settings: Settings;
	model: Pick<ReviewModel, 'provider' | 'model'>;
	canUseTools: boolean;
};

// Requests are the most it can take, with every allowed file-reader call
export function estimateReview(input: SizeInput): ReviewEstimate {
	const { files, groups, settings, model, canUseTools } = input;
	const { limits } = settings;
	const lines = files.reduce((sum, file) => sum + file.added + file.deleted, 0);
	const chars = groups.flat().reduce((sum, { text }) => sum + text.length, 0);
	const steps = groups.length + 1;

	const inputTokens = Math.ceil(chars / CHARS_PER_TOKEN) + steps * INSTRUCTION_TOKENS;
	const outputTokens = steps * ANSWER_TOKENS;
	return {
		files: files.length,
		lines,
		requests: steps * (canUseTools ? 1 + limits.fileReads : 1),
		tokens: inputTokens + outputTokens,
		cost: getCost(model, settings, inputTokens, outputTokens),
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

function getCost(model: SizeInput['model'], settings: Settings, input: number, output: number) {
	if (isFreeModel(model, settings)) {
		return 0;
	}
	return model.provider === GEMINI ? getGeminiCost(model.model, input, output) : null;
}
