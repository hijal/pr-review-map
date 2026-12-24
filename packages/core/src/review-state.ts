import { z } from 'zod';

export type ReviewState = { filesRead: string[]; dismissed: string[]; notes: string };

export const ReviewStatePatch = z.strictObject({
	filesRead: z.record(z.string(), z.boolean()).optional(),
	dismissed: z.record(z.string(), z.boolean()).optional(),
	notes: z.string().max(20_000).optional()
});

export type ReviewStatePatch = z.infer<typeof ReviewStatePatch>;
