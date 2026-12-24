import { expect, it } from 'vitest';
import { isNear, isScored, writeReport, type EvalFinding, type EvalRow } from './results.ts';
import { scoreRow } from './score.ts';
import { readExamples } from './examples.ts';

const [example] = readExamples(new URL('../../../evals/examples.json', import.meta.url));
const [problem] = example.problems;

const finding = (changes: Partial<EvalFinding> = {}): EvalFinding => ({
	severity: 'high',
	path: problem.path,
	line: problem.line,
	title: 'Wrong version',
	detail: '',
	label: null,
	...changes
});

const createRow = (findings: EvalFinding[]): EvalRow => ({
	id: '1',
	date: '2026-12-24T00:00:00.000Z',
	example: example.name,
	model: 'openrouter/a:free',
	verifier: 'openrouter/a:free',
	language: 'en',
	promptVersion: '3',
	problems: 4,
	requests: 9,
	tokens: 1000,
	cost: 0,
	seconds: 90,
	languageShare: 0.975,
	planted: 'dropped',
	findings
});

it('matches a finding in the same file within 10 lines', () => {
	expect(isNear(finding({ line: problem.line + 10 }), problem)).toBe(true);
	expect(isNear(finding({ line: problem.line + 11 }), problem)).toBe(false);
	expect(isNear(finding({ line: null }), problem)).toBe(false);
	expect(isNear(finding({ path: 'other.py' }), problem)).toBe(false);
});

it('lets a person decide what counts as found', async () => {
	const row = createRow([finding(), finding({ line: problem.line + 5 }), finding({ line: 1 })]);
	expect(isScored(row)).toBe(false);
	expect(writeReport([row])).toContain('| single run | not scored |');

	const answers = ['yes', 'no', 'wrong', 'right'];
	await scoreRow(row, example, () => Promise.resolve(answers.shift() ?? ''));
	expect(row.findings.map((item) => item.label)).toEqual([0, 'wrong', 'right']);
	expect(writeReport([row])).toContain('| single run | 1 of 4 | 3 | 1 | 0 | dropped | 9 |');
});

it('says when a model was run more than once', () => {
	expect(writeReport([createRow([]), createRow([])])).not.toContain('| single run |');
});
