import { z } from 'zod';
import { RISKS } from './risk.ts';
import { FINDING_TYPES } from './finding-types.ts';

export const SCHEMA_VERSION = 2;

const MAX_TEXT = 20_000;
const MAX_EVIDENCE = 2_000;
const MAX_ITEMS = 5_000;

const text = z.string().max(MAX_TEXT);
const requiredText = text.trim().min(1);
// Not trimmed, because a file name may start or end with a space
const path = text.min(1);
const count = z.int().nonnegative();
const commitId = z.string().regex(/^[0-9a-f]{40}$/, 'Expected a full commit id');
const risk = z.enum(RISKS);

function list<T extends z.ZodType>(item: T) {
	return z.array(item).max(MAX_ITEMS);
}

const file = z.object({
	path,
	oldPath: path.optional(),
	status: z.enum(['added', 'modified', 'renamed', 'deleted']),
	binary: z.boolean(),
	added: count,
	deleted: count,
	risk,
	summary: text,
	reason: requiredText,
	identicalTo: path.optional(),
	wasRead: z.boolean()
});

const finding = z.object({
	id: requiredText,
	severity: risk,
	type: z.enum(FINDING_TYPES),
	title: requiredText,
	detail: text,
	path,
	line: z.int().positive().nullable(),
	evidence: z.string().max(MAX_EVIDENCE).regex(/\S/, 'Evidence is missing'),
	method: z.enum(['read', 'ran']),
	fix: z.object({ before: text, after: text, note: text }).optional()
});

const shape = z.object({
	schemaVersion: z.literal(SCHEMA_VERSION),
	promptVersion: requiredText,
	language: requiredText,
	reviewedAt: z.iso.datetime({ offset: true }),
	pr: z.object({
		url: text
			.regex(/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/\d+$/, 'Expected a GitHub PR link')
			.nullable(),
		repo: requiredText,
		number: z.int().positive().nullable(),
		title: text,
		base: commitId,
		head: commitId
	}),
	verdict: z.object({
		decision: z.enum(['approve', 'comment', 'request-changes']),
		title: requiredText,
		reason: text
	}),
	totals: z.object({
		files: count,
		added: count,
		deleted: count,
		linesByRisk: z.record(risk, count)
	}),
	files: list(file),
	layers: list(z.object({ id: requiredText, label: requiredText })),
	nodes: list(
		z.object({
			id: requiredText,
			layer: requiredText,
			label: requiredText,
			files: list(path),
			summary: text
		})
	),
	edges: list(
		z.object({
			from: requiredText,
			to: requiredText,
			label: text,
			kind: z.enum(['flow', 'test'])
		})
	),
	tour: list(z.object({ title: requiredText, nodes: list(requiredText), narration: text })),
	findings: list(finding),
	dropped: list(z.object({ title: requiredText, reason: text })),
	security: z.object({
		reaches: list(
			z.object({
				area: z.enum(['internet', 'secrets', 'programs', 'files', 'sent-out']),
				detail: text
			})
		),
		checked: list(text),
		advice: list(text)
	}),
	tests: list(
		z.object({
			suite: requiredText,
			covers: text,
			missing: text,
			result: z.enum(['not-run', 'passed', 'failed']),
			detail: text
		})
	),
	gaps: z.object({ inPr: list(text), inReview: list(text) })
});

export type ReviewResult = z.infer<typeof shape>;

export const ReviewResult = shape.superRefine((review, ctx) => {
	const { files, layers, nodes, findings, totals } = review;

	const report = (path: PropertyKey[], message: string) => {
		ctx.addIssue({ code: 'custom', path, message });
	};

	const collectUnique = (values: string[], section: string, key: string) => {
		const seen = new Set<string>();
		values.forEach((value, index) => {
			if (seen.has(value)) {
				report([section, index, key], `"${value}" is listed twice`);
			}
			seen.add(value);
		});
		return seen;
	};

	const paths = collectUnique(
		files.map((item) => item.path),
		'files',
		'path'
	);
	const layerIds = collectUnique(
		layers.map((item) => item.id),
		'layers',
		'id'
	);
	const nodeIds = collectUnique(
		nodes.map((item) => item.id),
		'nodes',
		'id'
	);
	collectUnique(
		findings.map((item) => item.id),
		'findings',
		'id'
	);

	const requireKnown = (known: Set<string>, value: string, path: PropertyKey[], kind: string) => {
		if (!known.has(value)) {
			report(path, `Unknown ${kind} "${value}"`);
		}
	};

	files.forEach((item, index) => {
		if (item.identicalTo !== undefined) {
			requireKnown(paths, item.identicalTo, ['files', index, 'identicalTo'], 'file');
		}
	});
	nodes.forEach((node, index) => {
		requireKnown(layerIds, node.layer, ['nodes', index, 'layer'], 'layer');
		node.files.forEach((path, fileIndex) => {
			requireKnown(paths, path, ['nodes', index, 'files', fileIndex], 'file');
		});
	});
	review.edges.forEach((edge, index) => {
		requireKnown(nodeIds, edge.from, ['edges', index, 'from'], 'node');
		requireKnown(nodeIds, edge.to, ['edges', index, 'to'], 'node');
	});
	review.tour.forEach((step, index) => {
		step.nodes.forEach((id, nodeIndex) => {
			requireKnown(nodeIds, id, ['tour', index, 'nodes', nodeIndex], 'node');
		});
	});

	const filesByPath = new Map(files.map((item) => [item.path, item]));
	findings.forEach((item, index) => {
		const changedFile = filesByPath.get(item.path);
		if (!changedFile) {
			report(['findings', index, 'path'], `Unknown file "${item.path}"`);
			return;
		}
		if (changedFile.status === 'deleted' && item.line !== null) {
			report(['findings', index, 'line'], 'A deleted file has no line in the head commit');
		}
		if (item.severity === 'high' && changedFile.risk !== 'high') {
			report(['findings', index, 'severity'], `"${item.path}" must be high risk too`);
		}
	});

	const expected = countTotals(files);
	const requireTotal = (path: PropertyKey[], actual: number, wanted: number) => {
		if (actual !== wanted) {
			report(['totals', ...path], `Is ${actual}, but the files add up to ${wanted}`);
		}
	};
	requireTotal(['files'], totals.files, expected.files);
	requireTotal(['added'], totals.added, expected.added);
	requireTotal(['deleted'], totals.deleted, expected.deleted);
	for (const level of RISKS) {
		requireTotal(['linesByRisk', level], totals.linesByRisk[level], expected.linesByRisk[level]);
	}

	const decision = suggestDecision(findings, files);
	if (review.verdict.decision !== decision) {
		report(['verdict', 'decision'], `Expected "${decision}" for these findings and files`);
	}
});

export function countTotals(files: ReviewResult['files']): ReviewResult['totals'] {
	const totals = {
		files: files.length,
		added: 0,
		deleted: 0,
		linesByRisk: { high: 0, medium: 0, low: 0 }
	};
	for (const item of files) {
		totals.added += item.added;
		totals.deleted += item.deleted;
		totals.linesByRisk[item.risk] += item.added;
	}
	return totals;
}

export function suggestDecision(
	findings: ReviewResult['findings'],
	files: ReviewResult['files']
): ReviewResult['verdict']['decision'] {
	if (findings.some((item) => item.severity === 'high')) {
		return 'request-changes';
	}
	if (findings.length > 0 || files.some((item) => !item.wasRead)) {
		return 'comment';
	}
	return 'approve';
}
