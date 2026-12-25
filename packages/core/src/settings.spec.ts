import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, Settings } from './settings.ts';

const ai = {
	provider: 'my-provider',
	model: 'some-model',
	baseUrl: 'https://ai.example/v1',
	keyName: 'OTHER_API_KEY',
	requestsPerMinute: 20,
	requestsPerDay: 50,
	allowPrivate: false
};

describe('Settings', () => {
	it('accepts the defaults', () => {
		expect(Settings.safeParse(DEFAULT_SETTINGS).success).toBe(true);
	});

	it('drops the slash at the end of the address', () => {
		const settings = { ...DEFAULT_SETTINGS, ai: { ...ai, baseUrl: `${ai.baseUrl}/` } };
		expect(Settings.parse(settings).ai).toEqual(ai);
	});

	it.each([{ keyName: 'GITHUB_TOKEN' }, { baseUrl: 'http://ai.example/v1' }, { model: ' ' }])(
		'refuses a provider with %o',
		(change) => {
			const settings = { ...DEFAULT_SETTINGS, ai: { ...ai, ...change } };
			expect(Settings.safeParse(settings).success).toBe(false);
		}
	);
});
