import { DEFAULT_SETTINGS } from '@pr-review-map/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createModel } from './create-model.ts';
import { nextPacificMidnight } from './gemini.ts';
import { ModelError } from './model-error.ts';
import type { ChatInput } from './model.ts';

const now = new Date('2026-01-01T12:00:00Z');
const env = { GEMINI_API_KEY: 'g-key', OPENROUTER_API_KEY: 'o-key', OTHER_API_KEY: 'x-key' };
const settings = {
	...DEFAULT_SETTINGS,
	otherProviders: [
		{
			id: 'other',
			baseUrl: 'https://ai.example/v1/',
			keyName: 'OTHER_API_KEY',
			requestsPerMinute: 1,
			requestsPerDay: 1,
			allowPrivate: false
		}
	]
};
const gemini = { provider: 'gemini', model: 'gemini-4-hydrogen' };
const openRouter = { provider: 'openrouter', model: 'maker/model:free' };

const fetchMock = vi.fn<typeof fetch>();
const meter = { beforeRequest: vi.fn(), afterRequest: vi.fn() };
const tool = { name: 'read_file', description: 'Reads', parameters: { type: 'object' } };
const hello: ChatInput[] = [{ type: 'text', text: 'hello' }];

beforeEach(() => {
	vi.useFakeTimers({ now });
	vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
	vi.resetAllMocks();
});

function answerWith(body: object, status = 200, headers = {}) {
	fetchMock.mockResolvedValueOnce(Response.json(body, { status, headers }));
}

function startChat(choice: typeof gemini, changes = {}) {
	return createModel(choice, { ...settings, ...changes }, env, meter).startChat({
		instructions: 'rules',
		schema: { type: 'object' },
		tools: [tool]
	});
}

function getRequest(call: number) {
	const [url, init] = fetchMock.mock.calls[call];
	if (typeof init?.body !== 'string') {
		throw new Error('Expected a JSON body');
	}
	return { url, headers: init.headers, body: JSON.parse(init.body) as unknown };
}

async function getError(choice: typeof gemini) {
	const error: unknown = await startChat(choice)
		.send(hello, { allowTools: true })
		.catch((reason: unknown) => reason);
	if (!(error instanceof ModelError)) {
		throw new Error(`Expected a ModelError, got ${String(error)}`);
	}
	return { problem: error.problem, retryAt: error.retryAt, isReset: error.isReset };
}

describe('Gemini', () => {
	it('sends the whole conversation back and asks Google not to store it', async () => {
		const steps = [
			{ type: 'thought', signature: 'abc' },
			{ type: 'function_call', id: '1', name: 'read_file', arguments: { path: 'a.ts' } }
		];
		const usage = {
			total_input_tokens: 1_000_000,
			total_output_tokens: 100_000,
			total_thought_tokens: 100_000,
			total_tokens: 1_200_000
		};
		answerWith({ status: 'requires_action', steps, usage });
		answerWith({
			status: 'completed',
			steps: [{ type: 'model_output', content: [{ type: 'text', text: '{}' }] }]
		});

		const chat = startChat(gemini, { geminiIsPaid: true });
		const { toolCalls } = await chat.send(hello, { allowTools: true });
		expect(toolCalls).toEqual([{ id: '1', name: 'read_file', args: { path: 'a.ts' } }]);
		expect(meter.afterRequest).toHaveBeenCalledWith({ tokens: 1_200_000, cost: 3 });

		const result: ChatInput = { type: 'tool-result', call: toolCalls[0], text: 'content' };
		expect((await chat.send([result], { allowTools: false })).text).toBe('{}');
		expect(getRequest(1)).toMatchObject({
			headers: { 'x-goog-api-key': 'g-key' },
			body: {
				store: false,
				generation_config: { tool_choice: 'none' },
				input: [
					{ type: 'user_input' },
					...steps,
					{ type: 'function_result', call_id: '1', result: [{ type: 'text', text: 'content' }] }
				]
			}
		});
	});

	it('has no cost on the free tier', async () => {
		answerWith({ status: 'completed', usage: { total_input_tokens: 5, total_tokens: 5 } });
		await startChat(gemini).send(hello, { allowTools: true });
		expect(meter.afterRequest).toHaveBeenCalledWith({ tokens: 5, cost: 0 });
	});

	it.each([
		[429, 'rate_limit_exceeded', 'limit-reached', '2026-01-01T12:01:00Z', false],
		[429, 'quota_exceeded', 'limit-reached', '2026-01-02T08:00:00Z', true],
		[503, 'service_unavailable', 'model-busy', '2026-01-01T12:01:30Z', false],
		[401, 'authentication', 'bad-key', undefined, false],
		[402, 'payment_required', 'no-credit', undefined, false],
		[404, 'model_not_found', 'model-unavailable', undefined, false],
		[400, 'invalid_request', 'model-refused', undefined, false]
	])('understands %i %s', async (status, code, problem, retryAt, isReset) => {
		answerWith({ error: { code, message: 'secret text' } }, status);
		expect(await getError(gemini)).toEqual({
			problem,
			retryAt: retryAt === undefined ? undefined : new Date(retryAt),
			isReset
		});
	});

	it('waits a minute when the wait is not a number', async () => {
		const headers = { 'retry-after': 'Thu, 01 Jan 2026 13:00:00 GMT' };
		answerWith({ error: { code: 'rate_limit_exceeded' } }, 429, headers);
		expect(await getError(gemini)).toMatchObject({ retryAt: new Date('2026-01-01T12:01:00Z') });
	});

	it('knows when the day ends in California in summer too', () => {
		expect(nextPacificMidnight(new Date('2026-07-01T12:00:00Z'))).toEqual(
			new Date('2026-07-02T07:00:00Z')
		);
	});
});

describe('OpenAI-compatible providers', () => {
	it('sends the schema, tools and tool results', async () => {
		const call = {
			id: '1',
			type: 'function',
			function: { name: 'read_file', arguments: '{"path"' }
		};
		const message = { content: null, tool_calls: [call], reasoning_details: [{ text: 'hm' }] };
		answerWith({ choices: [{ finish_reason: 'tool_calls', message }], usage: { total_tokens: 7 } });
		answerWith({ choices: [{ finish_reason: 'stop', message: { content: '{}' } }] });

		const chat = startChat(openRouter);
		const { toolCalls } = await chat.send(hello, { allowTools: true });
		expect(toolCalls).toEqual([{ id: '1', name: 'read_file', args: undefined }]);
		await chat.send([{ type: 'tool-result', call: toolCalls[0], text: 'no' }], {
			allowTools: true
		});

		expect(getRequest(1)).toMatchObject({
			url: 'https://openrouter.ai/api/v1/chat/completions',
			headers: { authorization: 'Bearer o-key' },
			body: {
				provider: { require_parameters: true },
				response_format: { type: 'json_schema' },
				messages: [
					{ role: 'system', content: 'rules' },
					{ role: 'user', content: 'hello' },
					{ role: 'assistant', ...message },
					{ role: 'tool', tool_call_id: '1', content: 'no' }
				]
			}
		});
	});

	it('uses the base URL and key from the settings', async () => {
		answerWith({ choices: [{ message: { content: '{}' } }] });
		await startChat({ provider: 'other', model: 'm' }).send(hello, { allowTools: true });
		const { url, headers, body } = getRequest(0);
		expect(url).toBe('https://ai.example/v1/chat/completions');
		expect(headers).toMatchObject({ authorization: 'Bearer x-key' });
		expect(body).not.toHaveProperty('provider');
	});

	const sharedPool = { limit_source: 'upstream_provider_shared_pool' };
	const reset = String(Date.parse('2026-01-02T00:00:00Z'));

	it.each([
		['a busy model', 429, { metadata: sharedPool }, {}, 'model-busy', '2026-01-01T12:01:30Z'],
		[
			'the wait it asks for',
			429,
			{},
			{ 'retry-after': '300' },
			'model-busy',
			'2026-01-01T12:05:00Z'
		],
		[
			'my daily limit',
			429,
			{},
			{ 'x-ratelimit-reset': reset },
			'limit-reached',
			'2026-01-02T00:00:00Z'
		],
		[
			'a busy model inside a good answer',
			200,
			{ code: 502 },
			{},
			'model-busy',
			'2026-01-01T12:01:30Z'
		],
		['the end of free use', 429, { type: 'FreeUsageLimitError' }, {}, 'free-use-ended', undefined],
		[
			'when my credit resets',
			402,
			{ metadata: { resets_at: '2026-01-02T00:00:00Z' } },
			{},
			'limit-reached',
			'2026-01-02T00:00:00Z'
		],
		[
			'an unreadable reset time',
			402,
			{ metadata: { resets_at: 'soon' } },
			{},
			'no-credit',
			undefined
		],
		['no credit', 402, {}, {}, 'no-credit', undefined],
		['a wrong key', 401, {}, {}, 'bad-key', undefined],
		['an unknown model', 404, {}, {}, 'model-unavailable', undefined],
		['a refused request', 400, {}, {}, 'model-refused', undefined]
	])('understands %s', async (_, status, error, headers, problem, retryAt) => {
		answerWith({ error }, status, headers);
		expect(await getError(openRouter)).toMatchObject({
			problem,
			retryAt: retryAt === undefined ? undefined : new Date(retryAt)
		});
	});
});

describe('createModel', () => {
	const getProblem = (choice: typeof gemini, changes = {}, keys = env as object) => {
		try {
			createModel(choice, { ...settings, ...changes }, { ...keys }, meter);
		} catch (error) {
			return error instanceof ModelError ? error.problem : error;
		}
		return undefined;
	};

	it('needs a key', () => {
		expect(getProblem(gemini, {}, {})).toBe('ai-not-set-up');
		expect(getProblem(gemini, {}, { GEMINI_API_KEY: '' })).toBe('ai-not-set-up');
		expect(getProblem({ provider: 'removed', model: 'm' })).toBe('ai-not-set-up');
	});

	it('refuses paid models that are turned off or have no known price', () => {
		expect(getProblem({ ...openRouter, model: 'maker/model' })).toBe('model-unavailable');
		expect(getProblem({ ...gemini, model: 'new' }, { geminiIsPaid: true })).toBe(
			'model-unavailable'
		);
		expect(getProblem({ ...gemini, model: 'new' })).toBeUndefined();
	});
});

it('sends nothing when my limit is reached', async () => {
	meter.beforeRequest.mockImplementation(() => {
		throw new ModelError('limit-reached', 'limit');
	});
	expect((await getError(gemini)).problem).toBe('limit-reached');
	expect(fetchMock).not.toHaveBeenCalled();
});

it('says when there is no connection', async () => {
	const cause = Object.assign(new Error('not found'), { code: 'ENOTFOUND' });
	fetchMock.mockRejectedValueOnce(new TypeError('fetch failed', { cause }));
	expect(await getError(gemini)).toMatchObject({
		problem: 'no-connection',
		retryAt: new Date(now.getTime() + 60_000)
	});
});
