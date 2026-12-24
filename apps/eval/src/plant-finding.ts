import type { ReviewModel } from '@pr-review-map/review';
import { z } from 'zod';
import type { Example } from './examples.ts';

// Only the last pass over all groups has both of these
const overview = z.looseObject({
	verdict: z.looseObject({}),
	findings: z.array(z.unknown())
});

// Adds a wrong finding to the reviewer's answer, so the real verifier has to judge it
export function plantFinding(model: ReviewModel, planted: Example['planted']): ReviewModel {
	return {
		...model,
		startChat: (options) => {
			const chat = model.startChat(options);
			return {
				send: async (input, sendOptions) => {
					const reply = await chat.send(input, sendOptions);
					return { ...reply, text: addFinding(reply.text, planted) };
				}
			};
		}
	};
}

function addFinding(text: string, planted: Example['planted']) {
	let data: unknown;
	try {
		data = JSON.parse(text);
	} catch {
		// The review itself asks the model again
		return text;
	}
	const answer = overview.safeParse(data);
	return answer.success
		? JSON.stringify({ ...answer.data, findings: [...answer.data.findings, planted] })
		: text;
}
