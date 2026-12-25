import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createModel } from './create-model.ts';
import { ModelError } from './model-error.ts';
import type { ChatInput } from './model.ts';
import { listModels } from './providers.ts';

const now = new Date('2026-01-01T12:00:00Z');
const env = { OPENROUTER_API_KEY: 'o-key', OTHER_API_KEY: 'x-key' };
const other = {
	provider: 'other',
	model: 'm',
	baseUrl: 'https://ai.example/v1',
	keyName: 'OTHER_API_KEY',
	requestsPerMinute: 1,
	requestsPerDay: 1,
	allowPrivate: false
};
const openRouter = {
	...other,
	provider: 'openrouter',
	baseUrl: 'https://openrouter.ai/api/v1',
	keyName: 'OPENROUTER_API_KEY'
};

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

function startChat(ai: typeof other) {
	return createModel(ai, env, meter).startChat({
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

async function getError(ai: typeof other) {
	const error: unknown = await startChat(ai)
		.send(hello, { allowTools: true })
		.catch((reason: unknown) => reason);
	if (!(error instanceof ModelError)) {
		throw new Error(`Expected a ModelError, got ${String(error)}`);
	}
	return { problem: error.problem, retryAt: error.retryAt, isReset: error.isReset };
}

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
		await startChat(other).send(hello, { allowTools: true });
		const { url, headers, body } = getRequest(0);
		expect(url).toBe('https://ai.example/v1/chat/completions');
		expect(headers).toMatchObject({ authorization: 'Bearer x-key' });
		expect(body).not.toHaveProperty('provider');
	});

	it('stops file reading without tool_choice none at Cohere', async () => {
		answerWith({ choices: [{ message: { content: '{}' } }] });
		answerWith({ choices: [{ message: { content: '{}' } }] });
		await startChat(other).send(hello, { allowTools: false });
		await startChat({ ...other, baseUrl: 'https://api.cohere.ai/compatibility/v1' }).send(hello, {
			allowTools: false
		});
		expect(getRequest(0).body).toMatchObject({ tool_choice: 'none' });
		expect(getRequest(1).body).not.toHaveProperty('tools');
		expect(getRequest(1).body).not.toHaveProperty('tool_choice');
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
		['no credit at Agnes', 403, { code: 'insufficient_user_quota' }, {}, 'no-credit', undefined],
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

it('needs a key', () => {
	expect(() => createModel(other, { OTHER_API_KEY: '' }, meter)).toThrow(
		'OTHER_API_KEY is not set'
	);
});

it('sends nothing when my limit is reached', async () => {
	meter.beforeRequest.mockImplementation(() => {
		throw new ModelError('limit-reached', 'limit');
	});
	expect((await getError(other)).problem).toBe('limit-reached');
	expect(fetchMock).not.toHaveBeenCalled();
});

it('says when there is no connection', async () => {
	const cause = Object.assign(new Error('not found'), { code: 'ENOTFOUND' });
	fetchMock.mockRejectedValueOnce(new TypeError('fetch failed', { cause }));
	expect(await getError(other)).toMatchObject({
		problem: 'no-connection',
		retryAt: new Date(now.getTime() + 60_000)
	});
});

describe('listModels', () => {
	it('leaves out models that are known to miss a feature', async () => {
		const supported = ['tools', 'structured_outputs'];
		const free = { prompt: '0', completion: '0' };
		const paid = { prompt: '0', completion: '0.01' };
		const data = [
			{ id: 'd', pricing: paid },
			{ id: 'b', pricing: { input: 1 } },
			{ id: 'a', supported_parameters: supported, pricing: free }
		];
		answerWith({ data: [...data, { id: 'c', supported_parameters: ['tools'] }] });
		expect(await listModels(other, env)).toEqual({
			ok: true,
			models: [
				{ name: 'a', isFree: true },
				{ name: 'b', isFree: null },
				{ name: 'd', isFree: false }
			]
		});
	});

	it('does not ask without a key', async () => {
		expect(await listModels(other, {})).toEqual({ ok: false, reason: 'missing-key' });
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it.each([
		[401, 'refused'],
		[500, 'failed']
	])('says what is wrong after a %i', async (status, reason) => {
		vi.spyOn(console, 'error').mockReturnValue();
		answerWith({}, status);
		expect(await listModels(other, env)).toEqual({ ok: false, reason });
	});
});
