import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { CollectedChange, PrDetails } from '@pr-review-map/collect';
import type { ReviewEstimate, ReviewProgress, Settings } from '@pr-review-map/core';
import { analyzeChange, PROMPT_VERSION, type Meter, type Reviewer } from '@pr-review-map/review';
import { z } from 'zod';
import type { Example } from './examples.ts';
import { plantFinding } from './plant-finding.ts';
import { readReview, type EvalRow } from './results.ts';

const SavedRun = z.strictObject({
	requests: z.int(),
	tokens: z.int(),
	cost: z.number(),
	seconds: z.number(),
	steps: z.record(z.string(), z.unknown())
});

export type SavedRun = z.infer<typeof SavedRun>;

export type Setup = { example: string; model: string; verifier: string; language: string };

export class NotApprovedError extends Error {}

// Keeps the finished steps, so a run can go on after a daily limit
export function openRun(folder: string, setup: Setup) {
	const name = createHash('sha256')
		.update(JSON.stringify([setup, PROMPT_VERSION]))
		.digest('hex');
	const file = path.join(folder, `${name}.json`);
	const run: SavedRun = existsSync(file)
		? SavedRun.parse(JSON.parse(readFileSync(file, 'utf8')))
		: { requests: 0, tokens: 0, cost: 0, seconds: 0, steps: {} };
	return {
		run,
		save: () => {
			mkdirSync(folder, { recursive: true });
			writeFileSync(file, JSON.stringify(run));
		},
		remove: () => rmSync(file, { force: true })
	};
}

export type OpenRun = ReturnType<typeof openRun>;

export function countUsage(meter: Meter, { run, save }: OpenRun): Meter {
	return {
		beforeRequest: async () => {
			await meter.beforeRequest();
			run.requests++;
			save();
		},
		afterRequest: (usage) => {
			meter.afterRequest(usage);
			run.tokens += usage.tokens;
			run.cost += usage.cost;
			save();
		}
	};
}

type RunOptions = {
	example: Example;
	setup: Setup;
	details: PrDetails;
	change: CollectedChange;
	settings: Settings;
	analyzer: Reviewer;
	verifier: Reviewer;
	open: OpenRun;
	approve: (estimate: ReviewEstimate) => Promise<boolean>;
	onProgress: (progress: ReviewProgress) => void;
};

export async function runExample(options: RunOptions): Promise<EvalRow> {
	const { example, setup, analyzer, open, approve } = options;
	const { run, save, remove } = open;
	let startedAt: number | undefined;
	try {
		const result = await analyzeChange({
			details: options.details,
			change: options.change,
			language: setup.language,
			settings: options.settings,
			analyzer: { ...analyzer, model: plantFinding(analyzer.model, example.planted) },
			verifier: options.verifier,
			// The person has seen the estimate and agreed to it
			isSizeConfirmed: true,
			steps: {
				get: (name) => run.steps[name],
				save: (name, output) => {
					run.steps[name] = output;
					save();
				}
			},
			getUsage: () => run,
			onEstimate: async (estimate) => {
				if (!(await approve(estimate))) {
					throw new NotApprovedError('Nothing was sent');
				}
				startedAt = Date.now();
			},
			onProgress: options.onProgress
		});
		addTime();
		remove();
		return {
			id: crypto.randomUUID(),
			date: new Date().toISOString(),
			...setup,
			promptVersion: PROMPT_VERSION,
			problems: example.problems.length,
			requests: run.requests,
			tokens: run.tokens,
			cost: run.cost,
			seconds: Math.round(run.seconds),
			...readReview(result, example.planted)
		};
	} catch (error) {
		if (startedAt !== undefined) {
			addTime();
			save();
		}
		throw error;
	}

	function addTime() {
		run.seconds += (Date.now() - (startedAt ?? Date.now())) / 1000;
	}
}
