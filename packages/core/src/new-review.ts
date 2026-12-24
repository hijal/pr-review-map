import { z } from 'zod';

export const NewReview = z.strictObject({ link: z.string().max(500) });

export type NewReviewFailure = {
	reason: 'bad-link' | 'no-access' | 'github-limit' | 'github-failed';
	resetsAt?: string;
};
