import type { Example } from './examples.ts';
import { isNear, LABELS, type EvalRow } from './results.ts';

export type Choose = (question: string, choices: readonly string[]) => Promise<string>;

// A person decides. The line number only suggests which known problem a finding may describe
export async function scoreRow(row: EvalRow, { problems }: Example, choose: Choose) {
	for (const [index, problem] of problems.entries()) {
		for (const finding of row.findings.filter((item) => isNear(item, problem))) {
			if (finding.label !== null) {
				continue;
			}
			const question = `Known problem: ${problem.path}:${problem.line}\n  ${problem.text}\n${describe(finding)}\nIs it the same problem?`;
			if ((await choose(question, ['yes', 'no'])) === 'yes') {
				finding.label = index;
			}
		}
	}
	for (const finding of row.findings.filter((item) => item.label === null)) {
		const answer = await choose(`${describe(finding)}\nIs this finding right?`, LABELS);
		finding.label = LABELS.find((label) => label === answer) ?? null;
	}
}

function describe({ severity, path, line, title, detail }: EvalRow['findings'][number]) {
	return `Finding (${severity}): ${title}\n  ${path}:${line ?? '-'}\n  ${detail}`;
}
