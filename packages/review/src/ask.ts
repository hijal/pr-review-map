import { numberLine, type ReadFile } from '@pr-review-map/collect';
import { z } from 'zod';
import { ModelError } from './model-error.ts';
import type { ChatInput, ReviewModel, Tool, ToolCall } from './model.ts';
import { wrapPrContent } from './pr-content.ts';
import { cutText } from './prepare-files.ts';

const MAX_READ_CHARS = 60_000;
const MAX_ISSUES = 10;

const FILE_READER: Tool = {
	name: 'read_file',
	description:
		"Reads one file of the repository as it is after the pull request, also files the pull request didn't change.",
	parameters: {
		type: 'object',
		properties: { path: { type: 'string', description: 'Full path from the repository root' } },
		required: ['path'],
		additionalProperties: false
	}
};

const readArguments = z.object({ path: z.string() });

export type FileReader = { readFile: ReadFile; maxReads: number };

export type AskOptions<T extends z.ZodType> = {
	model: ReviewModel;
	instructions: string;
	question: string;
	schema: T;
	fileReader?: FileReader;
	// Throws when this review may not send another request
	checkBudget?: () => void;
};

export async function ask<T extends z.ZodType>(options: AskOptions<T>) {
	const { model, instructions, question, schema, fileReader, checkBudget } = options;
	const chat = model.startChat({
		instructions,
		schema: z.toJSONSchema(schema),
		tools: fileReader ? [FILE_READER] : []
	});
	const maxReads = fileReader ? fileReader.maxReads : 0;
	const readPaths = new Set<string>();
	let reads = 0;
	let hasFailed = false;
	let input: ChatInput[] = [{ type: 'text', text: question }];

	for (;;) {
		checkBudget?.();
		const { text, toolCalls } = await chat.send(input, { allowTools: reads < maxReads });

		let problem: string;
		if (toolCalls.length > 0) {
			input = [];
			problem = reads >= maxReads ? 'The model kept asking for files' : '';
			for (const call of toolCalls) {
				reads++;
				input.push({
					type: 'tool-result',
					call,
					text:
						fileReader && reads <= maxReads
							? await runFileReader(call, fileReader.readFile, readPaths)
							: 'No more files can be read. Answer with what you know.'
				});
			}
		} else {
			const parsed = parseAnswer(text, schema);
			if (parsed.ok) {
				return {
					answer: parsed.answer,
					readPaths: [...readPaths],
					isReadLimitReached: fileReader !== undefined && reads >= maxReads
				};
			}
			problem = parsed.problem;
			input = [
				{
					type: 'text',
					text: `Your answer doesn't match the schema:\n${problem}\nReturn the whole answer again as JSON.`
				}
			];
		}

		if (problem) {
			if (hasFailed) {
				throw new ModelError(
					'bad-answer',
					`${model.model} gave an unusable answer twice. ${problem}`
				);
			}
			hasFailed = true;
		}
	}
}

function parseAnswer<T extends z.ZodType>(
	text: string,
	schema: T
): { ok: true; answer: z.infer<T> } | { ok: false; problem: string } {
	let data: unknown;
	try {
		data = JSON.parse(text);
	} catch (error) {
		if (error instanceof SyntaxError) {
			return { ok: false, problem: 'It is not valid JSON.' };
		}
		throw error;
	}
	const result = schema.safeParse(data);
	if (result.success) {
		return { ok: true, answer: result.data };
	}
	const issues = result.error.issues
		.slice(0, MAX_ISSUES)
		.map((issue) => `- ${z.core.toDotPath(issue.path)}: ${issue.message}`);
	return { ok: false, problem: issues.join('\n') };
}

async function runFileReader(call: ToolCall, readFile: ReadFile, readPaths: Set<string>) {
	const args = readArguments.safeParse(call.args);
	if (call.name !== FILE_READER.name || !args.success) {
		return 'Call read_file with a "path".';
	}
	const { path } = args.data;
	const content = await readFile(path);
	if (!('text' in content)) {
		return `This file can't be read: ${content.kind}`;
	}
	readPaths.add(path);
	const numbered = content.text
		.split('\n')
		.map((line, index) => numberLine(index + 1, line))
		.join('\n');
	if (numbered.length > MAX_READ_CHARS) {
		return `${wrapPrContent(cutText(numbered, MAX_READ_CHARS))}\nThe rest of this file is not shown.`;
	}
	return wrapPrContent(numbered);
}
