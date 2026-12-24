import { describe, expect, it } from 'vitest';
import { canReviewPrivate, DEFAULT_SETTINGS, Settings } from './settings.ts';

const other = {
	id: 'other',
	baseUrl: 'https://ai.example/v1',
	keyName: 'OTHER_API_KEY',
	requestsPerMinute: 20,
	requestsPerDay: 50,
	allowPrivate: false
};

const isValid = (changes: object) =>
	Settings.safeParse({ ...DEFAULT_SETTINGS, ...changes }).success;

describe('Settings', () => {
	it('accepts the defaults', () => {
		expect(isValid({})).toBe(true);
	});

	it('accepts paid OpenRouter models only when they are turned on', () => {
		const analyzer = { provider: 'openrouter', model: 'maker/model' };
		const openRouter = { ...DEFAULT_SETTINGS.openRouter, allowPaid: true };
		expect(isValid({ analyzer })).toBe(false);
		expect(isValid({ analyzer, openRouter })).toBe(true);
		expect(isValid({ analyzer: { ...analyzer, model: 'maker/model:free' } })).toBe(true);
	});

	it.each([{ keyName: 'GITHUB_TOKEN' }, { baseUrl: 'http://ai.example/v1' }, { id: 'gemini' }])(
		'refuses a provider with %o',
		(change) => {
			expect(isValid({ otherProviders: [{ ...other, ...change }] })).toBe(false);
		}
	);
});

it('sends private code only where it is allowed', () => {
	const allows = (provider: string, changes: object = {}) =>
		canReviewPrivate({ provider, model: 'any:free' }, { ...DEFAULT_SETTINGS, ...changes });
	expect(allows('gemini')).toBe(false);
	expect(allows('gemini', { geminiIsPaid: true })).toBe(true);
	expect(allows('openrouter', { geminiIsPaid: true })).toBe(false);
	expect(allows('other', { otherProviders: [other] })).toBe(false);
	expect(allows('other', { otherProviders: [{ ...other, allowPrivate: true }] })).toBe(true);
});
