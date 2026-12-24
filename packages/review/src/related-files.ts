import {
	numberLine,
	usesName,
	type CollectedChange,
	type FileUse,
	type Uses
} from '@pr-review-map/collect';
import type { PreparedFile } from './prepare-files.ts';

const MAX_NAMES = 60;
const MAX_FILES_PER_NAME = 15;
const MAX_FILES = 12;
const MAX_MATCHES = 4;
const CONTEXT_LINES = 2;
const MAX_LINE_CHARS = 300;

const DECLARATIONS = [
	/^\s*(?:(?:export|default|public|private|protected|internal|static|abstract|final|async|pub|open|override)\s+)*(?:function\*?|class|interface|type|enum|struct|trait|def|func|fn|fun)\s+(?:\([^)]*\)\s*)?([A-Za-z_$][\w$]*)/,
	// Only at the start of a line, because a local variable has no users elsewhere
	/^(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)/,
	// A method, or a function in Java, C# and C
	/^\s*(?:[\w<>[\],*&?]+\s+){0,5}([A-Za-z_$][\w$]*)\s*\([^;]*\)[^;=)]*\{\s*$/
];
const TEST_FILE =
	/(?:^|\/)(?:tests?|__tests__|specs?|e2e)\/|\.(?:test|spec)\.|_test\.|(?:^|\/)test_/;
const SHORTEST_NAME = 3;
const COMMON_NAMES = new Set(
	'catch constructor create default fetch for function get if index init main render return run set setup switch test while with'.split(
		' '
	)
);

export type RelatedFiles = { names: Map<string, string[]>; uses: Uses };

export async function findRelatedFiles(
	prepared: PreparedFile[],
	{ readFile, findUses }: Pick<CollectedChange, 'readFile' | 'findUses'>
): Promise<RelatedFiles> {
	const names = new Map<string, string[]>();
	// Other code doesn't call what a test declares
	for (const item of prepared.filter(({ file }) => !TEST_FILE.test(file.path))) {
		const content = await readFile(item.file.path);
		names.set(item.file.path, listChangedNames(item, 'text' in content ? content.text : ''));
	}
	const all = [...new Set([...names.values()].flat())];
	const { files, isPartial } = await findUses(all.slice(0, MAX_NAMES));

	const counts = new Map<string, number>();
	for (const name of files.flatMap((file) => file.names)) {
		counts.set(name, (counts.get(name) ?? 0) + 1);
	}
	// A name that is used everywhere is more likely an ordinary word
	const isRare = (name: string) => (counts.get(name) ?? 0) <= MAX_FILES_PER_NAME;
	return {
		names,
		uses: {
			files: files
				.map((file) => ({ ...file, names: file.names.filter(isRare) }))
				.filter((file) => file.names.length > 0),
			isPartial: isPartial || all.length > MAX_NAMES
		}
	};
}

export function showRelated(group: PreparedFile[], { names, uses }: RelatedFiles) {
	const wanted = new Set(group.flatMap(({ file }) => names.get(file.path) ?? []));
	const files = uses.files
		.map((file) => ({ ...file, names: file.names.filter((name) => wanted.has(name)) }))
		.filter((file) => file.names.length > 0)
		.toSorted((a, b) => b.names.length - a.names.length)
		.slice(0, MAX_FILES);
	const text =
		files.length === 0
			? ''
			: `\n\nUnchanged files that may use what this change touches, only the matching lines:\n\n${files.map(showUse).join('\n\n')}`;
	return { text, paths: files.map((file) => file.path) };
}

function showUse({ path, names, text }: FileUse) {
	const lines = text.split('\n');
	const matches = lines
		.flatMap((line, index) => (names.some((name) => usesName(line, name)) ? [index] : []))
		.slice(0, MAX_MATCHES);
	const shown = lines.flatMap((line, index) =>
		matches.some((match) => Math.abs(match - index) <= CONTEXT_LINES)
			? [numberLine(index + 1, line.slice(0, MAX_LINE_CHARS))]
			: []
	);
	return `=== ${JSON.stringify(path)} (unchanged)\n${shown.join('\n')}`;
}

// The names declared on a changed line, and the functions and classes around it
export function listChangedNames({ file, text }: PreparedFile, headText: string) {
	const headLines = headText.split('\n');
	const names = new Set<string>();
	const openBlocks: Block[] = [];
	let enteredLines = 0;
	let nextLine = 1;
	for (const line of text.split('\n').filter((item) => item !== '@@')) {
		const separator = line.indexOf('|');
		const number = Number(line.slice(1, separator));
		if (number > 0) {
			nextLine = number + 1;
		}
		if (line.startsWith('+') || line.startsWith('-')) {
			const content = line.slice(separator + 2);
			const lineIndex = number > 0 ? number - 1 : nextLine - 1;
			for (; enteredLines < lineIndex; enteredLines++) {
				enterLine(openBlocks, headLines[enteredLines]);
			}
			const indent = content.trim() === '' ? 0 : getIndent(content);
			const around = openBlocks.filter((block) => block.indent < indent).toReversed();
			for (const name of [findDeclaredName(content), ...around.map((block) => block.name)]) {
				if (name !== undefined) {
					names.add(name);
				}
			}
		}
	}
	if (file.status === 'deleted' || file.status === 'renamed') {
		const oldPath = file.oldPath ?? file.path;
		names.add(oldPath.slice(oldPath.lastIndexOf('/') + 1).replace(/\..*$/, ''));
	}
	return [...names].filter(
		(name) => name.length >= SHORTEST_NAME && !COMMON_NAMES.has(name.toLowerCase())
	);
}

// A line that later lines can be inside of, because they have more indentation
type Block = { indent: number; name: string | undefined };

function enterLine(openBlocks: Block[], line: string) {
	if (line.trim() === '') {
		return;
	}
	const indent = getIndent(line);
	while ((openBlocks.at(-1)?.indent ?? -1) >= indent) {
		openBlocks.pop();
	}
	openBlocks.push({ indent, name: findDeclaredName(line) });
}

function getIndent(line: string) {
	return line.length - line.trimStart().length;
}

function findDeclaredName(line: string) {
	for (const pattern of DECLARATIONS) {
		const name = pattern.exec(line)?.[1];
		if (name) {
			return name;
		}
	}
	return undefined;
}
