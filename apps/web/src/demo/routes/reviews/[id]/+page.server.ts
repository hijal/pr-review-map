import type { ServerLoad } from '@sveltejs/kit';
import { example } from '#lib/server/example-review.ts';
import { highlightFindings } from '#lib/server/highlight.ts';

export const entries: () => { id: string }[] = () => [{ id: 'example' }];

export const load: ServerLoad = async () => ({
	review: example,
	code: await highlightFindings(example.findings)
});
