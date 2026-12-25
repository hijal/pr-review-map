import { z } from 'zod';

export const NewReview = z.strictObject({
	link: z.string().max(500),
	sendPrivate: z.boolean().optional(),
	// Makes a new review even when the same one exists
	isRepeat: z.boolean().optional()
});

export type NewestCheck = { isOutdated: boolean };

export type NewReviewFailure = {
	reason:
		| 'bad-link'
		| 'no-access'
		| 'github-limit'
		| 'github-failed'
		| 'github-unreachable'
		| 'too-large'
		| 'ai-not-set-up'
		| 'missing-key'
		| 'private-not-allowed'
		| 'confirm-private';
	resetsAt?: string;
	provider?: string;
	keyName?: string;
};
