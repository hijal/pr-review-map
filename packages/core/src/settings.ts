import { z } from 'zod';

const wholeNumber = z.int().min(1).max(1_000_000_000);

export const ModelChoice = z.strictObject({
	provider: z.string().min(1).max(50),
	model: z.string().trim().min(1).max(200)
});

export type ModelChoice = z.infer<typeof ModelChoice>;

export const AiSetup = z.strictObject({
	provider: z.string().regex(/^[a-z0-9][a-z0-9-]{0,49}$/),
	model: ModelChoice.shape.model,
	baseUrl: z
		.url({ protocol: /^https$/ })
		.max(500)
		.transform((url) => url.replace(/(?<!\/)\/+$/, '')),
	// Only the variable's name. The ending keeps other secrets, such as GITHUB_TOKEN, from being sent
	keyName: z.string().regex(/^[A-Z][A-Z0-9_]{0,90}_API_KEY$/),
	requestsPerMinute: wholeNumber,
	requestsPerDay: wholeNumber,
	allowPrivate: z.boolean()
});

export type AiSetup = z.infer<typeof AiSetup>;

// The settings that are saved together. Every provider is saved on its own
export const GeneralSettings = z.strictObject({
	monthlyCostLimit: z.number().min(0).max(10_000),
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
});

export type GeneralSettings = z.infer<typeof GeneralSettings>;

export const Settings = GeneralSettings.extend({
	providers: z.array(AiSetup).max(50),
	// The provider of new reviews. Null only when there are no providers
	activeProvider: z.string().nullable()
})
	.refine(({ providers }) => new Set(providers.map(getName)).size === providers.length, {
		path: ['providers'],
		message: 'Two providers have the same name'
	})
	.refine(
		({ providers, activeProvider }) =>
			activeProvider === null
				? providers.length === 0
				: providers.map(getName).includes(activeProvider),
		{ path: ['activeProvider'], message: 'Expected one of the providers' }
	);

export type Settings = z.infer<typeof Settings>;

export const DEFAULT_SETTINGS: Settings = {
	providers: [],
	activeProvider: null,
	monthlyCostLimit: 8,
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

export function getActiveProvider({ providers, activeProvider }: Settings) {
	return providers.find(({ provider }) => provider === activeProvider);
}

function getName({ provider }: AiSetup) {
	return provider;
}

// The change to PATCH: which provider new reviews use
export const ActiveProvider = z.strictObject({ activeProvider: AiSetup.shape.provider });
