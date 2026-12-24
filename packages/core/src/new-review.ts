import { z } from 'zod';

export const NewReview = z.strictObject({
	link: z.string().max(500),
	sendPrivate: z.boolean().optional()
});

export type NewReviewFailure = {
	reason:
		| 'bad-link'
		| 'no-access'
		| 'github-limit'
		| 'github-failed'
		| 'ai-not-set-up'
		| 'private-not-allowed'
		| 'confirm-private';
	resetsAt?: string;
	provider?: string;
};
