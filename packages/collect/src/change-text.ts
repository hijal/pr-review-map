import type { ChangedFile } from './changed-files.ts';
import type { FileContent } from './file-reader.ts';
import type { Git } from './git.ts';

const CONTEXT_LINES = 12;
const HUNK = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/;

export type ReadFile = (path: string) => Promise<FileContent>;

// Git only decides which lines are shown. The text comes from the readers, which hide secrets
export async function readChange(
	git: Git,
	{ base, head }: { base: string; head: string },
	{ readBaseFile, readFile }: { readBaseFile: ReadFile; readFile: ReadFile },
	file: ChangedFile
): Promise<FileContent> {
	const oldPath = file.oldPath ?? file.path;
	const before = file.status === 'added' ? undefined : await readBaseFile(oldPath);
	const after = file.status === 'deleted' ? undefined : await readFile(file.path);
	let hasHiddenKey = false;
	for (const content of [before, after]) {
		if (content && !('text' in content)) {
			return content;
		}
		hasHiddenKey ||= content?.hasHiddenKey === true;
	}

	const oldLines = before && 'text' in before ? before.text.split('\n') : [];
	const newLines = after && 'text' in after ? after.text.split('\n') : [];
	const paths = file.oldPath ? [file.oldPath, file.path] : [file.path];
	const diff = await git.run([
		'--literal-pathspecs',
		'diff',
		'--find-renames',
		'--no-ext-diff',
		'--no-textconv',
		'--no-color',
		`--unified=${CONTEXT_LINES}`,
		base,
		head,
		'--',
		...paths
	]);

	const shown: string[] = [];
	let oldNumber = 0;
	let newNumber = 0;
	let inHunk = false;
	for (const line of diff.toString().split('\n')) {
		const hunk = HUNK.exec(line);
		if (hunk) {
			inHunk = true;
			oldNumber = Number(hunk[1]);
			newNumber = Number(hunk[2]);
			shown.push('@@');
		} else if (inHunk && line.startsWith('+')) {
			shown.push(`+${numberLine(newNumber, newLines[newNumber - 1])}`);
			newNumber++;
		} else if (inHunk && line.startsWith('-')) {
			shown.push(`-${numberLine('', oldLines[oldNumber - 1])}`);
			oldNumber++;
		} else if (inHunk && line.startsWith(' ')) {
			shown.push(` ${numberLine(newNumber, newLines[newNumber - 1])}`);
			oldNumber++;
			newNumber++;
		} else if (line.startsWith('diff --git')) {
			inHunk = false;
		}
	}
	return { kind: 'text', text: shown.join('\n'), ...(hasHiddenKey && { hasHiddenKey }) };
}

export function numberLine(number: number | string, text: string) {
	return `${String(number).padStart(5)}| ${text}`;
}
