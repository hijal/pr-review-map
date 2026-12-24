import type { ReviewResult } from '@pr-review-map/core';
import type { Git } from './git.ts';

export type ChangedFile = Pick<
	ReviewResult['files'][number],
	'path' | 'oldPath' | 'status' | 'binary' | 'added' | 'deleted' | 'identicalTo'
>;

const EMPTY_BLOB = 'e69de29bb2d1d6434b8b29ae775ad8c2e48c5391';
const DIFF = ['diff', '-z', '--find-renames', '--no-ext-diff', '--no-textconv', '--no-abbrev'];

const STATUSES: Record<string, ChangedFile['status']> = {
	A: 'added',
	M: 'modified',
	T: 'modified',
	R: 'renamed',
	D: 'deleted'
};

export async function listChangedFiles(git: Git, base: string, head: string) {
	const raw = (await git.run([...DIFF, '--raw', base, head, '--'])).toString();
	const numstat = (await git.run([...DIFF, '--numstat', base, head, '--'])).toString();

	const counts = parseCounts(numstat);
	const firstPathByBlob = new Map<string, string>();
	const files: ChangedFile[] = [];

	const parts = raw.split('\0');
	for (let index = 0; index < parts.length - 1;) {
		const [, , , blob, statusCode] = parts[index++].split(' ');
		const status = STATUSES[statusCode[0]];
		const oldPath = status === 'renamed' ? parts[index++] : undefined;
		const path = parts[index++];
		const count = counts.get(path);
		if (!count) {
			throw new Error(`git gave no line count for ${path}`);
		}

		const file: ChangedFile = { path, status, ...count };
		if (oldPath !== undefined) {
			file.oldPath = oldPath;
		}
		if (status !== 'deleted' && blob !== EMPTY_BLOB) {
			const identicalTo = firstPathByBlob.get(blob);
			if (identicalTo === undefined) {
				firstPathByBlob.set(blob, path);
			} else {
				file.identicalTo = identicalTo;
			}
		}
		files.push(file);
	}
	return files;
}

function parseCounts(numstat: string) {
	const counts = new Map<string, Pick<ChangedFile, 'binary' | 'added' | 'deleted'>>();
	const parts = numstat.split('\0');
	for (let index = 0; index < parts.length - 1;) {
		const [added, deleted, ...rest] = parts[index++].split('\t');
		let path = rest.join('\t');
		if (path === '') {
			// A rename has its old and new path in the next two parts
			path = parts[index + 1];
			index += 2;
		}
		const binary = added === '-';
		counts.set(path, {
			binary,
			added: binary ? 0 : Number(added),
			deleted: binary ? 0 : Number(deleted)
		});
	}
	return counts;
}
