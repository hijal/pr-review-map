export const REVIEW_STATUSES = ['waiting', 'running', 'paused', 'ready', 'failed'] as const;

export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export const REVIEW_PROBLEMS = [
	'no-access',
	'too-large',
	'model-busy',
	'limit-reached',
	'free-use-ended',
	'github-limit',
	'ai-not-set-up',
	'bad-key',
	'no-credit',
	'model-unavailable',
	'model-refused',
	'bad-answer',
	'private-not-allowed',
	'new-commit',
	'no-connection',
	'unexpected'
] as const;

export type ReviewProblem = (typeof REVIEW_PROBLEMS)[number];

export const REVIEW_STEPS = ['collect', 'analyze', 'verify', 'map'] as const;

export type ReviewStep = (typeof REVIEW_STEPS)[number];

export type ReviewProgress = { step: ReviewStep; done: number; total: number };

export type ReviewEstimate = {
	files: number;
	lines: number;
	requests: number;
	tokens: number;
	// Null when the price is not known
	cost: number | null;
	isLarge: boolean;
};
