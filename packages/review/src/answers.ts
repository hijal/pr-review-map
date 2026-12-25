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
	path: text,
	line: z.number().refine(Number.isInteger, 'Must be a whole number').nullable(),
	evidence: requiredText,
	fix: z.object({ before: text, after: text, note: text }).nullable()
});

const gaps = z.object({ inPr: z.array(text), inReview: z.array(text) });

export const GroupAnswer = z.object({
	files: z.array(z.object({ path: text, summary: text, risk, reason: requiredText })),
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

const verdict = z.object({ title: requiredText, reason: text });

export const OverviewAnswer = z.object({
	verdict,
	findings: z.array(finding),
	gaps
});

export type OverviewAnswer = z.infer<typeof OverviewAnswer>;

export type AnswerFinding = z.infer<typeof finding>;

export const VerifierAnswer = z.object({
	findings: z.array(
		z.object({
			id: requiredText,
			verdict: z.enum(['confirmed', 'dropped', 'uncertain']),
			severity: risk,
			reason: requiredText
		})
	),
	disprovedGaps: z.array(text)
});

export type VerifierAnswer = z.infer<typeof VerifierAnswer>;

const MAX_LAYERS = 6;
const MAX_BOXES = 15;

const mapShape = z.object({
	verdict,
	layers: z.array(z.object({ id: requiredText, label: requiredText })),
	nodes: z.array(
		z.object({
			id: requiredText,
			layer: requiredText,
			label: requiredText,
			files: z.array(text),
			summary: text
		})
	),
	edges: z.array(z.object({ from: text, to: text, label: text, kind: z.enum(['flow', 'test']) })),
	tour: z.array(z.object({ title: requiredText, nodes: z.array(text), narration: requiredText }))
});

export type MapAnswer = z.infer<typeof mapShape>;

// The model gets these messages when its map doesn't fit the review
export function createMapAnswer(paths: string[]) {
	const knownPaths = new Set(paths);
	return mapShape.superRefine(({ layers, nodes, edges, tour }, ctx) => {
		const report = (path: PropertyKey[], message: string) => {
			ctx.addIssue({ code: 'custom', path, message });
		};
		const layerIds = new Set(layers.map((layer) => layer.id));
		const nodeIds = new Set(nodes.map((node) => node.id));
		if (layerIds.size !== layers.length || nodeIds.size !== nodes.length) {
			report([], 'Every layer and box needs its own id');
		}
		if (layers.length > MAX_LAYERS || nodes.length > MAX_BOXES) {
			report([], `Use at most ${MAX_LAYERS} layers and ${MAX_BOXES} boxes`);
		}
		if (nodes.length === 0 || tour.length === 0) {
			report([], 'The map needs a box and the tour needs a step');
		}
		nodes.forEach((node, index) => {
			if (!layerIds.has(node.layer)) {
				report(['nodes', index, 'layer'], `Unknown layer "${node.layer}"`);
			}
			if (node.files.length === 0) {
				report(['nodes', index, 'files'], 'A box needs a file');
			}
			for (const path of node.files.filter((item) => !knownPaths.has(item))) {
				report(['nodes', index, 'files'], `Unknown file "${path}"`);
			}
		});
		edges.forEach(({ from, to }, index) => {
			if (!nodeIds.has(from) || !nodeIds.has(to) || from === to) {
				report(['edges', index], 'An arrow must join two different boxes');
			}
		});
		tour.forEach((step, index) => {
			for (const id of step.nodes.filter((item) => !nodeIds.has(item))) {
				report(['tour', index, 'nodes'], `Unknown box "${id}"`);
			}
		});
	});
}
