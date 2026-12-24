import { FINDING_TYPES, RISKS } from '@pr-review-map/core';
import { z } from 'zod';

// Refinements don't show up in the JSON schema, and some providers refuse length limits there
const text = z.string();
const requiredText = text.refine((value) => value.trim() !== '', 'Must not be empty');
const risk = z.enum(RISKS);

const finding = z.object({
	severity: risk,
	type: z.enum(FINDING_TYPES),
	title: requiredText,
	detail: text,
	path: requiredText,
	line: z.number().nullable(),
	evidence: requiredText,
	fix: z.object({ before: text, after: text, note: text }).nullable()
});

const gaps = z.object({ inPr: z.array(text), inReview: z.array(text) });

export const GroupAnswer = z.object({
	files: z.array(z.object({ path: requiredText, summary: text, risk, reason: requiredText })),
	findings: z.array(finding),
	security: z.object({
		reaches: z.array(
			z.object({
				area: z.enum(['internet', 'secrets', 'programs', 'files', 'sent-out']),
				detail: text
			})
		),
		checked: z.array(text),
		advice: z.array(text)
	}),
	tests: z.array(z.object({ suite: requiredText, covers: text, missing: text })),
	gaps,
	connections: text
});

export type GroupAnswer = z.infer<typeof GroupAnswer>;

export const OverviewAnswer = z.object({
	verdict: z.object({ title: requiredText, reason: text }),
	findings: z.array(finding),
	gaps
});

export type OverviewAnswer = z.infer<typeof OverviewAnswer>;

export type AnswerFinding = z.infer<typeof finding>;
