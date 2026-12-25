import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, getActiveProvider, Settings } from './settings.ts';

const ai = {
	provider: 'my-provider',
	model: 'some-model',
	baseUrl: 'https://ai.example/v1',
	keyName: 'OTHER_API_KEY',
	requestsPerMinute: 20,
	requestsPerDay: 50,
	allowPrivate: false
};

const withProviders = (...providers: (typeof ai)[]) => ({
	...DEFAULT_SETTINGS,
	providers,
	activeProvider: ai.provider
});

describe('Settings', () => {
	it('accepts the defaults', () => {
		expect(Settings.safeParse(DEFAULT_SETTINGS).success).toBe(true);
	});

	it('drops the slash at the end of the address', () => {
		const settings = withProviders({ ...ai, baseUrl: `${ai.baseUrl}/` });
		expect(Settings.parse(settings).providers).toEqual([ai]);
	});

	it.each([{ keyName: 'GITHUB_TOKEN' }, { baseUrl: 'http://ai.example/v1' }, { model: ' ' }])(
		'refuses a provider with %o',
		(change) => {
			expect(Settings.safeParse(withProviders({ ...ai, ...change })).success).toBe(false);
		}
	);

	it('finds the active provider', () => {
		const other = { ...ai, provider: 'other' };
		expect(getActiveProvider(Settings.parse(withProviders(other, ai)))).toEqual(ai);
	});

	it.each([
		['two providers with one name', withProviders(ai, ai)],
		['an unknown active provider', withProviders({ ...ai, provider: 'other' })],
		['no active provider', { ...withProviders(ai), activeProvider: null }]
	])('refuses %s', (_, settings) => {
		expect(Settings.safeParse(settings).success).toBe(false);
	});
});
