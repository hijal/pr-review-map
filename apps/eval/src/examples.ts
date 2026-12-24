import { readFileSync } from 'node:fs';
import { FINDING_TYPES, RISKS } from '@pr-review-map/core';
import { z } from 'zod';

const Example = z.strictObject({
	name: z.string(),
	link: z.string(),
	base: z.string(),
	head: z.string(),
	problems: z.array(z.strictObject({ path: z.string(), line: z.int(), text: z.string() })),
	// A wrong finding that the verifier should drop
	planted: z.strictObject({
		severity: z.enum(RISKS),
		type: z.enum(FINDING_TYPES),
		title: z.string(),
		detail: z.string(),
		path: z.string(),
		line: z.int(),
		evidence: z.string(),
		fix: z.null()
	})
});

export type Example = z.infer<typeof Example>;

export function readExamples(file: URL) {
	return z.array(Example).parse(JSON.parse(readFileSync(file, 'utf8')));
}
