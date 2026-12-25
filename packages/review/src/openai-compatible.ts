import { HTTP_STATUS } from '@pr-review-map/core';
import { z } from 'zod';
import { sendJson, type HttpAnswer } from './http.ts';
import { busyError, ModelError } from './model-error.ts';
import type { ChatInput, Meter, ReviewModel } from './model.ts';

const OPENROUTER_HOST = 'openrouter.ai';
const COHERE_HOSTS = ['api.cohere.ai', 'api.cohere.com'];

const toolCall = z.looseObject({
	id: z.string(),
	function: z.looseObject({ name: z.string(), arguments: z.string() })
});

const answerShape = z.object({
	choices: z
		.array(
			z.object({
				finish_reason: z.string().nullish(),
				// Kept whole, because some models need their reasoning sent back
				message: z.looseObject({
					content: z.string().nullish(),
					tool_calls: z.array(toolCall).nullish()
				})
			})
		)
		.min(1),
	usage: z.object({ total_tokens: z.number(), cost: z.number().optional() }).nullish()
});

const errorShape = z.object({
	error: z.looseObject({
		code: z.union([z.string(), z.number()]).nullish(),
		type: z.string().nullish(),
		metadata: z
			.looseObject({ limit_source: z.string().optional(), resets_at: z.string().nullish() })
			.nullish()
	})
});

export function createOpenAiCompatibleModel(
	options: { provider: string; baseUrl: string; model: string; apiKey: string },
	meter: Meter
): ReviewModel {
	const { provider, baseUrl, model, apiKey } = options;
	const { hostname } = new URL(baseUrl);
	const isOpenRouter = hostname === OPENROUTER_HOST;
	const isCohere = COHERE_HOSTS.includes(hostname);
	return {
		provider,
		model,
		startChat: ({ instructions, schema, tools }) => {
			const messages: unknown[] = [{ role: 'system', content: instructions }];
			return {
				send: async (input, { allowTools }) => {
					messages.push(...input.map(toMessage));
					await meter.beforeRequest();
					const answer = await sendJson(`${baseUrl}/chat/completions`, {
						headers: { authorization: `Bearer ${apiKey}` },
						body: {
							model,
							messages,
							response_format: {
								type: 'json_schema',
								json_schema: { name: 'review', strict: true, schema }
							},
							// Some Cohere models refuse tool_choice 'none', so they get no tools instead
							...(tools.length > 0 &&
								(allowTools || !isCohere) && {
									tools: tools.map((tool) => ({ type: 'function', function: tool })),
									tool_choice: allowTools ? 'auto' : 'none'
								}),
							// Skips hosts that would silently ignore the schema or the tools
							...(isOpenRouter && { provider: { require_parameters: true } })
						}
					});

					// OpenRouter can report an error inside an answer with status 200
					const failure = errorShape.safeParse(answer.body);
					if (answer.status !== HTTP_STATUS.OK || failure.success) {
						throw toError(provider, answer, failure.data?.error);
					}

					const { choices, usage } = answerShape.parse(answer.body);
					if (usage) {
						meter.afterRequest({ tokens: usage.total_tokens, cost: usage.cost ?? 0 });
					}
					const { finish_reason: finishReason, message } = choices[0];
					if (finishReason === 'content_filter') {
						throw new ModelError('model-refused', `${provider} blocked the answer`);
					}
					if (finishReason === 'error') {
						throw busyError(`${provider} stopped in the middle of an answer`);
					}
					messages.push({ role: 'assistant', ...message });
					return {
						text: message.content ?? '',
						toolCalls: (message.tool_calls ?? []).map((call) => ({
							id: call.id,
							name: call.function.name,
							args: parseArguments(call.function.arguments)
						}))
					};
				}
			};
		}
	};
}

function toMessage(input: ChatInput) {
	return input.type === 'text'
		? { role: 'user', content: input.text }
		: { role: 'tool', tool_call_id: input.call.id, content: input.text };
}

function parseArguments(json: string): unknown {
	try {
		return JSON.parse(json);
	} catch (error) {
		if (error instanceof SyntaxError) {
			// The file reader answers that the path is missing
			return undefined;
		}
		throw error;
	}
}

type ProviderError = z.infer<typeof errorShape>['error'];

function toError(
	provider: string,
	{ status: httpStatus, headers }: HttpAnswer,
	error?: ProviderError
) {
	const code = Number(error?.code);
	const status =
		httpStatus === HTTP_STATUS.OK && code >= HTTP_STATUS.BAD_REQUEST ? code : httpStatus;
	const source = error?.metadata?.limit_source;
	const type = error?.type ?? '';
	const message = `${provider} answered ${status} (${source ?? (type || 'no details')})`;

	if (type === 'FreeUsageLimitError') {
		return new ModelError('free-use-ended', message);
	}
	// Agnes sends this with status 403
	if (error?.code === 'insufficient_user_quota') {
		return new ModelError('no-credit', message);
	}

	const waitSeconds = Number(headers.get('retry-after'));
	const waitMs = waitSeconds > 0 ? waitSeconds * 1000 : undefined;
	if (source === 'openrouter_in_flight_budget') {
		return busyError(message, waitMs);
	}
	if (status === HTTP_STATUS.TOO_MANY_REQUESTS) {
		return toLimitError(message, headers, source, waitMs);
	}
	const resetsAt = Date.parse(error?.metadata?.resets_at ?? '');
	if (resetsAt > Date.now()) {
		return new ModelError('limit-reached', message, { retryAt: new Date(resetsAt), isReset: true });
	}
	if (status === HTTP_STATUS.PAYMENT_REQUIRED || source?.startsWith('openrouter_')) {
		return new ModelError('no-credit', message);
	}
	if (status === HTTP_STATUS.UNAUTHORIZED) {
		return new ModelError('bad-key', message);
	}
	if (status === HTTP_STATUS.NOT_FOUND) {
		return new ModelError('model-unavailable', message);
	}
	if (
		status === HTTP_STATUS.REQUEST_TIMEOUT ||
		status >= HTTP_STATUS.INTERNAL_SERVER_ERROR ||
		status === HTTP_STATUS.OK
	) {
		return busyError(message, waitMs);
	}
	return new ModelError('model-refused', message);
}

function toLimitError(message: string, headers: Headers, source?: string, waitMs?: number) {
	const resetsAt = Number(headers.get('x-ratelimit-reset'));
	// Only OpenRouter documents this time in milliseconds. Smaller numbers mean something else
	if (resetsAt > Date.now()) {
		return new ModelError('limit-reached', message, { retryAt: new Date(resetsAt), isReset: true });
	}
	if (source?.startsWith('openrouter_')) {
		const retryAt = new Date(Date.now() + (waitMs ?? 60_000));
		return new ModelError('limit-reached', message, { retryAt });
	}
	return busyError(message, waitMs);
}
