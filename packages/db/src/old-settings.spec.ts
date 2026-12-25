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
	expect(convert('gemini').ai).toMatchObject({ keyName: 'GEMINI_API_KEY', allowPrivate: true });
	expect(convert('openrouter').ai).toMatchObject({ requestsPerDay: 1000, allowPrivate: false });
	expect(convert('other')).toEqual({
		ai: { provider: 'other', model: 'some-model', ...connection },
		monthlyCostLimit: 3,
		limits,
		keepDays: 30
	});
	expect(Settings.parse(convertOldSettings(old)).ai).toBeNull();
});

it('leaves new settings as they are', () => {
	expect(convertOldSettings(DEFAULT_SETTINGS)).toBe(DEFAULT_SETTINGS);
});
