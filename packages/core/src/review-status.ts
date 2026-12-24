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
	'unexpected'
] as const;

export type ReviewProblem = (typeof REVIEW_PROBLEMS)[number];
