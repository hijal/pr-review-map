import { DEFAULT_SETTINGS, Settings } from '@pr-review-map/core';
import { expect, it } from 'vitest';
import { convertOldSettings } from './old-settings.ts';

const { limits } = DEFAULT_SETTINGS;
const connection = {
	baseUrl: 'https://ai.example/v1',
	keyName: 'OTHER_API_KEY',
	requestsPerMinute: 5,
	requestsPerDay: 6,
	allowPrivate: true
};
const old = {
	analyzer: null,
	verifier: { provider: 'gemini', model: 'some-model' },
	geminiIsPaid: true,
	monthlyCostLimit: 3,
	openRouter: { allowPaid: false, requestsPerMinute: 10, requestsPerDay: 1000 },
	otherProviders: [{ id: 'other', ...connection }],
	limits,
	keepDays: 30
};

const convert = (provider: string) =>
	Settings.parse(convertOldSettings({ ...old, analyzer: { provider, model: 'some-model' } }));

it('keeps the old provider, model and limits', () => {
	expect(convert('gemini').providers).toMatchObject([
		{ keyName: 'GEMINI_API_KEY', allowPrivate: true }
	]);
	expect(convert('openrouter').providers).toMatchObject([
		{ requestsPerDay: 1000, allowPrivate: false }
	]);
	expect(convert('other')).toEqual({
		providers: [{ provider: 'other', model: 'some-model', ...connection }],
		activeProvider: 'other',
		monthlyCostLimit: 3,
		limits,
		keepDays: 30
	});
	expect(Settings.parse(convertOldSettings(old)).providers).toEqual([]);
});

it('moves a single provider into the list', () => {
	const ai = { provider: 'other', model: 'some-model', ...connection };
	const others = { monthlyCostLimit: 3, limits, keepDays: null };
	expect(Settings.parse(convertOldSettings({ ai, ...others }))).toEqual({
		providers: [ai],
		activeProvider: 'other',
		...others
	});
	expect(Settings.parse(convertOldSettings({ ai: null, ...others }))).toEqual({
		providers: [],
		activeProvider: null,
		...others
	});
});

it('leaves new settings as they are', () => {
	expect(convertOldSettings(DEFAULT_SETTINGS)).toBe(DEFAULT_SETTINGS);
});
