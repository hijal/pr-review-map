import { GEMINI, HTTP_STATUS } from '@pr-review-map/core';
import { z } from 'zod';
import { sendJson, type HttpAnswer } from './http.ts';
import { busyError, ModelError } from './model-error.ts';
import type { ChatInput, Meter, ReviewModel, ToolCall } from './model.ts';
import { getGeminiCost } from './prices.ts';

export const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta';

const DAY_SECONDS = 24 * 60 * 60;

// Steps are kept whole, because thoughts must be sent back exactly as they came
const step = z.looseObject({ type: z.string() });
const functionCall = z.object({ id: z.string(), name: z.string(), arguments: z.unknown() });
const modelOutput = z.object({
	content: z.array(z.looseObject({ type: z.string(), text: z.string().optional() })).default([])
});

const answerShape = z.object({
	status: z.string(),
	steps: z.array(step).default([]),
	usage: z
		.object({
			total_input_tokens: z.number().default(0),
			total_output_tokens: z.number().default(0),
			total_thought_tokens: z.number().default(0),
			total_tokens: z.number().default(0)
		})
		.optional()
});

const errorShape = z.object({ error: z.object({ code: z.union([z.string(), z.number()]) }) });

export function createGeminiModel(
	{ model, apiKey, isPaid }: { model: string; apiKey: string; isPaid: boolean },
	meter: Meter
): ReviewModel {
	return {
		provider: GEMINI,
		model,
		startChat: ({ instructions, schema, tools }) => {
			const history: unknown[] = [];
			return {
				send: async (input, { allowTools }) => {
					history.push(...input.map(toStep));
					await meter.beforeRequest();
					const answer = await sendJson(`${GEMINI_URL}/interactions`, {
						headers: { 'x-goog-api-key': apiKey },
						body: {
							model,
							// Google keeps requests by default
							store: false,
							system_instruction: instructions,
							input: history,
							response_format: { type: 'text', mime_type: 'application/json', schema },
							...(tools.length > 0 && {
								tools: tools.map((tool) => ({ type: 'function', ...tool })),
								generation_config: { tool_choice: allowTools ? 'auto' : 'none' }
							})
						}
					});
					if (answer.status !== HTTP_STATUS.OK) {
						throw toError(answer);
					}

					const { status, steps, usage } = answerShape.parse(answer.body);
					if (usage) {
						const output = usage.total_output_tokens + usage.total_thought_tokens;
						meter.afterRequest({
							tokens: usage.total_tokens,
							cost: isPaid ? getGeminiCost(model, usage.total_input_tokens, output) : 0
						});
					}
					if (status === 'failed' || status === 'cancelled') {
						throw busyError(`Gemini ended the request as ${status}`);
					}
					history.push(...steps);
					return { text: getText(steps), toolCalls: getToolCalls(steps) };
				}
			};
		}
	};
}

function toStep(input: ChatInput) {
	if (input.type === 'text') {
		return { type: 'user_input', content: [{ type: 'text', text: input.text }] };
	}
	return {
		type: 'function_result',
		name: input.call.name,
		call_id: input.call.id,
		result: [{ type: 'text', text: input.text }]
	};
}

function getText(steps: z.infer<typeof step>[]) {
	return steps
		.filter((item) => item.type === 'model_output')
		.flatMap((item) => modelOutput.parse(item).content)
		.map((part) => (part.type === 'text' ? (part.text ?? '') : ''))
		.join('');
}

function getToolCalls(steps: z.infer<typeof step>[]): ToolCall[] {
	return steps
		.filter((item) => item.type === 'function_call')
		.map((item) => functionCall.parse(item))
		.map(({ id, name, arguments: args }) => ({ id, name, args }));
}

function toError({ status, headers, body }: HttpAnswer) {
	const parsed = errorShape.safeParse(body);
	const code = parsed.success ? String(parsed.data.error.code) : 'unknown';
	const message = `Gemini answered ${status} (${code})`;

	if (status === HTTP_STATUS.TOO_MANY_REQUESTS) {
		if (code === 'quota_exceeded') {
			const retryAt = nextPacificMidnight(new Date());
			return new ModelError('limit-reached', message, { retryAt, isReset: true });
		}
		const waitSeconds = Number(headers.get('retry-after'));
		const waitMs = waitSeconds > 0 ? waitSeconds * 1000 : 60_000;
		return new ModelError('limit-reached', message, { retryAt: new Date(Date.now() + waitMs) });
	}
	if (status === HTTP_STATUS.UNAUTHORIZED || code === 'permission_denied') {
		return new ModelError('bad-key', message);
	}
	if (status === HTTP_STATUS.PAYMENT_REQUIRED) {
		return new ModelError('no-credit', message);
	}
	if (status === HTTP_STATUS.NOT_FOUND) {
		return new ModelError('model-unavailable', message);
	}
	if (status >= HTTP_STATUS.INTERNAL_SERVER_ERROR || status === HTTP_STATUS.CLIENT_CLOSED_REQUEST) {
		return busyError(message);
	}
	return new ModelError('model-refused', message);
}

// Google resets daily quotas at midnight in this time zone. An hour off on the two days the clocks change
export function nextPacificMidnight(now: Date) {
	const parts = new Intl.DateTimeFormat('en-US', {
		timeZone: 'America/Los_Angeles',
		hourCycle: 'h23',
		hour: 'numeric',
		minute: 'numeric',
		second: 'numeric'
	}).formatToParts(now);
	const get = (type: string) => Number(parts.find((part) => part.type === type)?.value);
	const passed = get('hour') * 3600 + get('minute') * 60 + get('second');
	return new Date(now.getTime() + (DAY_SECONDS - passed) * 1000);
}
