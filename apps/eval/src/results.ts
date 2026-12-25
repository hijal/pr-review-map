import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { RISKS, type ReviewResult } from '@pr-review-map/core';
import { getLanguageShare } from '@pr-review-map/review';
import { z } from 'zod';
import type { Example } from './examples.ts';

const MAX_LINE_DISTANCE = 10;

export const LABELS = ['right', 'wrong', 'unsure'] as const;

const EvalFinding = z.strictObject({
	severity: z.enum(RISKS),
	path: z.string(),
	line: z.int().nullable(),
	title: z.string(),
	detail: z.string(),
	// Set by a person. A number is the known problem that it describes
	label: z.union([z.enum(LABELS), z.int()]).nullable()
});

export type EvalFinding = z.infer<typeof EvalFinding>;

const EvalRow = z.strictObject({
	id: z.string(),
	date: z.string(),
	example: z.string(),
	model: z.string(),
	verifier: z.string(),
	language: z.string(),
	promptVersion: z.string(),
	problems: z.int(),
	requests: z.int(),
	tokens: z.int(),
	cost: z.number(),
	seconds: z.number(),
	languageShare: z.number(),
	planted: z.enum(['dropped', 'uncertain', 'shown']),
	findings: z.array(EvalFinding)
});

export type EvalRow = z.infer<typeof EvalRow>;

export function readRows(file: URL) {
	return existsSync(file) ? z.array(EvalRow).parse(JSON.parse(readFileSync(file, 'utf8'))) : [];
}

export function saveRows(rows: EvalRow[], { results, report }: { results: URL; report: URL }) {
	writeFileSync(results, `${JSON.stringify(rows, null, '\t')}\n`);
	writeFileSync(report, writeReport(rows));
}

export function readReview(
	{ findings, dropped, files, tour, verdict, language }: ReviewResult,
	{ title }: Example['planted']
): Pick<EvalRow, 'findings' | 'planted' | 'languageShare'> {
	const real = findings.filter((finding) => finding.title !== title);
	const text = [
		verdict.title,
		verdict.reason,
		...files.flatMap((file) => [file.summary, file.reason]),
		...real.flatMap((finding) => [finding.title, finding.detail]),
		...tour.map((step) => step.narration)
	].join(' ');

	let planted: EvalRow['planted'] = 'uncertain';
	if (real.length < findings.length) {
		planted = 'shown';
	} else if (dropped.some((item) => item.title === title)) {
		planted = 'dropped';
	}
	return {
		planted,
		languageShare: getLanguageShare(text, language),
		findings: real.map(({ severity, path, line, title, detail }) => ({
			severity,
			path,
			line,
			title,
			detail,
			label: null
		}))
	};
}

export function isNear(finding: EvalFinding, problem: Example['problems'][number]) {
	return (
		finding.path === problem.path &&
		finding.line !== null &&
		Math.abs(finding.line - problem.line) <= MAX_LINE_DISTANCE
	);
}

export function isScored(row: EvalRow) {
	return row.findings.every((finding) => finding.label !== null);
}

export function writeReport(rows: EvalRow[]) {
	const runs = Map.groupBy(rows, nameSetup);
	const lines = rows.map((row) => {
		const found = new Set(row.findings.map(({ label }) => label).filter(Number.isInteger)).size;
		const count = (label: EvalFinding['label']) =>
			row.findings.filter((finding) => finding.label === label).length;
		const scores = isScored(row)
			? [`${found} of ${row.problems}`, row.problems - found, count('wrong'), count('unsure')]
			: ['not scored', '–', '–', '–'];
		return [
			row.date.slice(0, 10),
			row.model,
			row.verifier === row.model ? 'same' : row.verifier,
			runs.get(nameSetup(row))?.length === 1 ? 'single run' : 'one of several',
			...scores,
			row.planted,
			row.requests,
			row.tokens,
			`$${row.cost.toFixed(2)}`,
			`${(row.seconds / 60).toFixed(1)} min`,
			`${row.language} ${Math.round(row.languageShare * 100)}%`
		];
	});
	const head = [
		'Date',
		'Model',
		'Verifier',
		'Runs',
		'Found',
		'Missed',
		'Wrong',
		'Unsure',
		'Planted finding',
		'Requests',
		'Tokens',
		'Cost',
		'Time',
		'Language'
	];
	const table = [head, head.map(() => '---'), ...lines].map((cells) => `| ${cells.join(' | ')} |`);
	return `# Model comparison

Written by \`pnpm eval\`. Don't edit it by hand.

${table.join('\n')}

- The known problems are too few to rank models fairly. Add more in \`examples.json\`.
- A single run can be lucky or unlucky. Run a model two or three times before you compare it.
- "Found" and "Wrong" were decided by a person.
- "Planted finding" is a wrong finding added on purpose. "dropped" is the right answer.
- "Cost" is what the provider reported. Many report nothing, which shows as $0.00.
- "Language" is the share of letters in the language's own script. Code names lower it.
`;
}

function nameSetup({ example, model, verifier, language, promptVersion }: EvalRow) {
	return [example, model, verifier, language, promptVersion].join(' ');
}
