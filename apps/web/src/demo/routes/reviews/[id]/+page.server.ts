import type { ServerLoad } from '@sveltejs/kit';
import { example } from '#lib/server/example-review.ts';

export const entries: () => { id: string }[] = () => [{ id: 'example' }];

export const load: ServerLoad = () => ({ review: example });
