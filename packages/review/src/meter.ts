import { ModelError } from './model-error.ts';
import type { Meter, Usage } from './model.ts';

// `reserve` counts a request, or gives the reset time when a limit is reached
export function createMeter(
	reserve: () => Date | undefined,
	addUsage: (usage: Usage) => void
): Meter {
	return {
		beforeRequest: () => {
			const retryAt = reserve();
			if (retryAt) {
				throw new ModelError('limit-reached', 'My AI limit is reached', { retryAt, isReset: true });
			}
		},
		afterRequest: addUsage
	};
}
