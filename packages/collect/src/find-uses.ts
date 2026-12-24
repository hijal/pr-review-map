import { hideSecrets, isSecretFile } from '@pr-review-map/core';
import { SYMLINK_MODE, type TreeEntry } from './file-reader.ts';
import type { Git } from './git.ts';

const CODE_FILE =
	/\.(?:[cm]?[jt]sx?|svelte|vue|astro|py|rb|php|go|rs|java|kts?|scala|cs|swift|dart|c|h|cc|cpp|hpp|mm?|ex|exs|sh|bash|sql|graphql)$/i;
const SKIPPED_FOLDERS = new Set([
	'node_modules',
	'vendor',
	'third_party',
	'dist',
	'build',
	'out',
	'coverage'
]);
const MAX_SEARCHED_FILES = 2_000;
const MAX_FILE_BYTES = 256 * 1024;
const FILES_PER_READ = 200;

export type FileUse = { path: string; names: string[]; text: string };

export type Uses = { files: FileUse[]; isPartial: boolean };

export async function findUses(
	git: Git,
	tree: Map<string, TreeEntry>,
	changedPaths: Set<string>,
	names: string[]
): Promise<Uses> {
	const candidates = [...tree].filter(
		([path, { mode, type }]) =>
			type === 'blob' && mode !== SYMLINK_MODE && !changedPaths.has(path) && isCode(path)
	);
	if (names.length === 0 || candidates.length === 0) {
		return { files: [], isPartial: false };
	}
	const folders = new Set([...changedPaths].map(getTopFolder));
	const searched = candidates
		.toSorted(
			([a], [b]) => Number(folders.has(getTopFolder(b))) - Number(folders.has(getTopFolder(a)))
		)
		.slice(0, MAX_SEARCHED_FILES);

	const ids = [...new Set(searched.map(([, entry]) => entry.id))];
	// All at once, because git would otherwise download them one by one
	await git.run(
		[
			'fetch',
			'--quiet',
			'--no-tags',
			'--no-write-fetch-head',
			'--filter=blob:none',
			'--stdin',
			'origin'
		],
		ids.join('\n')
	);
	const texts = await readBlobs(git, ids);

	const files: FileUse[] = [];
	for (const [path, { id }] of searched) {
		const text = texts.get(id);
		if (text === undefined) {
			continue;
		}
		const used = names.filter((name) => usesName(text, name));
		if (used.length > 0) {
			files.push({ path, names: used, text: hideSecrets(text) });
		}
	}
	return { files, isPartial: candidates.length > searched.length || texts.size < ids.length };
}

export function usesName(text: string, name: string) {
	const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
	return new RegExp(`(?<![\\w$])${escaped}(?![\\w$])`).test(text);
}

function isCode(path: string) {
	return (
		CODE_FILE.test(path) &&
		!isSecretFile(path) &&
		!path.split('/').some((folder) => SKIPPED_FOLDERS.has(folder))
	);
}

function getTopFolder(path: string) {
	return path.split('/', 2).slice(0, -1).join('/');
}

async function readBlobs(git: Git, ids: string[]) {
	const sizes = (
		await git.run(['cat-file', '--batch-check=%(objectname) %(objectsize)'], ids.join('\n'))
	).toString();
	const small = sizes
		.trim()
		.split('\n')
		.map((line) => line.split(' '))
		.filter(([, size]) => Number(size) <= MAX_FILE_BYTES)
		.map(([id]) => id);

	const texts = new Map<string, string>();
	for (let start = 0; start < small.length; start += FILES_PER_READ) {
		const output = await git.run(
			['cat-file', '--batch=%(objectname) %(objectsize)'],
			small.slice(start, start + FILES_PER_READ).join('\n')
		);
		for (let offset = 0; offset < output.length;) {
			const headerEnd = output.indexOf('\n', offset);
			const [id, size] = output.subarray(offset, headerEnd).toString().split(' ');
			const end = headerEnd + 1 + Number(size);
			texts.set(id, output.subarray(headerEnd + 1, end).toString());
			offset = end + 1;
		}
	}
	return texts;
}
