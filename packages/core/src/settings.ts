import { z } from 'zod';

export const GEMINI = 'gemini';
export const OPENROUTER = 'openrouter';

const wholeNumber = z.int().min(1).max(1_000_000_000);

export const ModelChoice = z.strictObject({
	provider: z.string().min(1).max(50),
	model: z.string().trim().min(1).max(200)
});

export type ModelChoice = z.infer<typeof ModelChoice>;

const otherProvider = z.strictObject({
	id: z
		.string()
		.regex(/^[a-z0-9][a-z0-9-]{0,49}$/)
		.refine((id) => id !== GEMINI && id !== OPENROUTER, 'This name is already used'),
	baseUrl: z.url({ protocol: /^https$/ }).max(500),
	// Only the variable's name. The ending keeps other secrets, such as GITHUB_TOKEN, from being sent
	keyName: z.string().regex(/^[A-Z][A-Z0-9_]{0,90}_API_KEY$/),
	requestsPerMinute: wholeNumber,
	requestsPerDay: wholeNumber,
	allowPrivate: z.boolean()
});

export type OtherProvider = z.infer<typeof otherProvider>;

export const Settings = z
	.strictObject({
		analyzer: ModelChoice.nullable(),
		verifier: ModelChoice.nullable(),
		geminiIsPaid: z.boolean(),
		monthlyCostLimit: z.number().min(0).max(10_000),
		openRouter: z.strictObject({
			allowPaid: z.boolean(),
			requestsPerMinute: wholeNumber,
			requestsPerDay: wholeNumber
		}),
		otherProviders: z.array(otherProvider).max(20),
		limits: z.strictObject({
			largeFiles: wholeNumber,
			largeLines: wholeNumber,
			maxFiles: wholeNumber,
			maxLines: wholeNumber,
			requests: wholeNumber,
			fileReads: z.int().min(0).max(50),
			tokens: wholeNumber,
			minutes: z.int().min(1).max(240)
		}),
		keepDays: z.int().min(1).max(3650).nullable()
	})
	.superRefine((settings, ctx) => {
		const ids = settings.otherProviders.map((provider) => provider.id);
		if (new Set(ids).size !== ids.length) {
			ctx.addIssue({ code: 'custom', path: ['otherProviders'], message: 'Names must differ' });
		}
		for (const task of ['analyzer', 'verifier'] as const) {
			const choice = settings[task];
			if (!choice) {
				continue;
			}
			if (![GEMINI, OPENROUTER, ...ids].includes(choice.provider)) {
				ctx.addIssue({ code: 'custom', path: [task], message: 'Unknown provider' });
			}
			if (isPaidOpenRouterModel(choice) && !settings.openRouter.allowPaid) {
				ctx.addIssue({ code: 'custom', path: [task], message: 'The model must end in :free' });
			}
		}
	});

export type Settings = z.infer<typeof Settings>;

export const DEFAULT_SETTINGS: Settings = {
	analyzer: null,
	verifier: null,
	geminiIsPaid: false,
	monthlyCostLimit: 8,
	openRouter: { allowPaid: false, requestsPerMinute: 20, requestsPerDay: 50 },
	otherProviders: [],
	limits: {
		largeFiles: 100,
		largeLines: 10_000,
		maxFiles: 300,
		maxLines: 30_000,
		requests: 40,
		fileReads: 8,
		tokens: 400_000,
		minutes: 15
	},
	keepDays: null
};

export function isPaidOpenRouterModel({ provider, model }: ModelChoice) {
	return provider === OPENROUTER && !model.endsWith(':free');
}

export function canReviewPrivate({ provider }: ModelChoice, settings: Settings) {
	if (provider === GEMINI) {
		return settings.geminiIsPaid;
	}
	return settings.otherProviders.some((other) => other.id === provider && other.allowPrivate);
}

export function isFreeModel(choice: ModelChoice, settings: Settings) {
	if (choice.provider === GEMINI) {
		return !settings.geminiIsPaid;
	}
	return choice.provider === OPENROUTER && !isPaidOpenRouterModel(choice);
}
