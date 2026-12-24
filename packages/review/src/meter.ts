import { setTimeout as sleep } from 'node:timers/promises';
import { ModelError } from './model-error.ts';
import type { Meter, Usage } from './model.ts';

// Stopping loses the conversation, so a limit per minute could stop the same step forever
const LONGEST_WAIT_MS = 60_000;

// `reserve` counts a request, or gives the reset time when a limit is reached
export function createMeter(
	reserve: () => Date | undefined,
	addUsage: (usage: Usage) => void
): Meter {
	return {
		beforeRequest: async () => {
			for (let retryAt = reserve(); retryAt; retryAt = reserve()) {
				const waitMs = retryAt.getTime() - Date.now();
				if (waitMs > LONGEST_WAIT_MS) {
					throw new ModelError('limit-reached', 'My AI limit is reached', {
						retryAt,
						isReset: true
					});
				}
				await sleep(Math.max(waitMs, 0));
			}
		},
		afterRequest: addUsage
	};
}
