// Dollars for a million tokens, from https://ai.google.dev/gemini-api/docs/pricing
export const PRICES_CHECKED = '2026-12-24';

const GEMINI_PRICES: Record<string, { input: number; output: number }> = {
	'gemini-4-hydrogen': { input: 1.5, output: 7.5 },
	'gemini-4-neon': { input: 3, output: 15 },
	'gemini-4-carbon': { input: 4, output: 20 }
};

export const PRICED_GEMINI_MODELS = Object.keys(GEMINI_PRICES);

export function getGeminiCost(model: string, inputTokens: number, outputTokens: number) {
	const { input, output } = GEMINI_PRICES[model];
	return (inputTokens * input + outputTokens * output) / 1_000_000;
}
