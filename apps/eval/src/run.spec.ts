import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { CollectedChange, FileContent } from '@pr-review-map/collect';
import { DEFAULT_SETTINGS } from '@pr-review-map/core';
import type { Meter, ReviewModel } from '@pr-review-map/review';
import { afterEach, beforeEach, expect, it } from 'vitest';
import type { Example } from './examples.ts';
import { countUsage, NotApprovedError, openRun, runExample, type OpenRun } from './run.ts';

const setup = { example: 'e', model: 'm', verifier: 'm', language: 'en' };
const example: Example = {
	name: 'e',
	link: '',
	base: 'a'.repeat(40),
	head: 'b'.repeat(40),
	problems: [],
	planted: {
		severity: 'high',
		type: 'correctness',
		title: 'Planted',
		detail: '',
		path: 'a.ts',
		line: 1,
		evidence: 'run();',
		fix: null
	}
};
const text: FileContent = { kind: 'text', text: 'run();' };
const change: CollectedChange = {
	files: [{ path: 'a.ts', status: 'added', binary: false, added: 1, deleted: 0 }],
	readFile: () => Promise.resolve(text),
	readBaseFile: () => Promise.resolve({ kind: 'missing' }),
	readChange: () => Promise.resolve(text),
	findUses: () => Promise.resolve({ files: [], isPartial: false })
};
const gaps = { inPr: [], inReview: [] };
const verdict = { title: 'Runs it', reason: '' };
const GROUP = {
	files: [{ path: 'a.ts', summary: 'Runs', risk: 'low', reason: 'Small' }],
	findings: [],
	security: { reaches: [], checked: [], advice: [] },
	tests: [],
	gaps,
	connections: ''
};
const OVERVIEW = { verdict, findings: [], gaps };
const DROPPED = {
	findings: [{ id: 'F1', verdict: 'dropped', severity: 'high', reason: 'a.ts:1 is fine' }],
	disprovedGaps: []
};
const MAP = {
	verdict,
	layers: [{ id: 'app', label: 'App' }],
	nodes: [{ id: 'a', layer: 'app', label: 'A', files: ['a.ts'], summary: '' }],
	edges: [],
	tour: [{ title: 'Start', nodes: ['a'], narration: 'It runs.' }]
};

let folder: string;

beforeEach(() => {
	folder = mkdtempSync(path.join(tmpdir(), 'eval-'));
});

afterEach(() => {
	rmSync(folder, { recursive: true });
});

function createModel(replies: object[], meter: Meter): ReviewModel {
	return {
		provider: 'p',
		model: 'm',
		startChat: () => ({
			send: () => {
				meter.beforeRequest();
				const reply = replies.shift();
				if (!reply) {
					return Promise.reject(new Error('Daily limit'));
				}
				meter.afterRequest({ tokens: 10, cost: 0 });
				return Promise.resolve({ text: JSON.stringify(reply), toolCalls: [] });
			}
		})
	};
}

function start(open: OpenRun, replies: object[], isApproved = true) {
	const meter = countUsage({ beforeRequest: () => undefined, afterRequest: () => undefined }, open);
	const reviewer = { model: createModel(replies, meter), canUseTools: false };
	return runExample({
		example,
		setup,
		details: {
			link: { owner: 'a', repo: 'b', number: 1 },
			isPrivate: false,
			title: '',
			description: '',
			baseBranch: 'main',
			headBranch: 'x',
			commitMessages: [],
			base: example.base,
			head: example.head
		},
		change,
		settings: DEFAULT_SETTINGS,
		analyzer: reviewer,
		verifier: reviewer,
		open,
		approve: () => Promise.resolve(isApproved),
		onProgress: () => undefined
	});
}

it('sends nothing without permission', async () => {
	const open = openRun(folder, setup);
	await expect(start(open, [GROUP], false)).rejects.toBeInstanceOf(NotApprovedError);
	expect(open.run.requests).toBe(0);
});

it('goes on after a limit and counts every request', async () => {
	await expect(start(openRun(folder, setup), [GROUP, OVERVIEW])).rejects.toThrow('Daily limit');

	const row = await start(openRun(folder, setup), [DROPPED, MAP]);
	expect(row).toMatchObject({ requests: 5, tokens: 40, planted: 'dropped', findings: [] });
	expect(openRun(folder, setup).run.requests).toBe(0);
});

it('notices when the verifier keeps the planted finding', async () => {
	const kept = { ...DROPPED, findings: [{ ...DROPPED.findings[0], verdict: 'confirmed' }] };
	const row = await start(openRun(folder, setup), [GROUP, OVERVIEW, kept, MAP]);
	expect(row).toMatchObject({ planted: 'shown', findings: [] });
});
