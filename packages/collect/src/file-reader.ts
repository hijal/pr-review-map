import { hideSecrets, isSecretFile } from '@pr-review-map/core';
import type { Git } from './git.ts';

export type FileContent =
	| { kind: 'text' | 'symlink'; text: string }
	| { kind: 'missing' | 'secret' | 'binary' | 'submodule' | 'too-large' };

const MAX_FILE_BYTES = 1024 * 1024;
const SYMLINK_MODE = '120000';

export async function createFileReader(git: Git, head: string) {
	const tree = (await git.run(['ls-tree', '-r', '-z', '--full-tree', head])).toString();
	const entries = new Map(
		tree
			.split('\0')
			.slice(0, -1)
			.map((entry) => {
				const separator = entry.indexOf('\t');
				const [mode, type, id] = entry.slice(0, separator).split(' ');
				return [entry.slice(separator + 1), { mode, type, id }];
			})
	);

	return async function readFile(path: string): Promise<FileContent> {
		const entry = entries.get(path);
		if (!entry) {
			return { kind: 'missing' };
		}
		if (isSecretFile(path)) {
			return { kind: 'secret' };
		}
		if (entry.type !== 'blob') {
			return { kind: 'submodule' };
		}

		const size = Number((await git.run(['cat-file', '-s', entry.id])).toString());
		if (size > MAX_FILE_BYTES) {
			return { kind: 'too-large' };
		}
		const content = await git.run(['cat-file', 'blob', entry.id]);
		if (content.includes(0)) {
			return { kind: 'binary' };
		}
		return {
			kind: entry.mode === SYMLINK_MODE ? 'symlink' : 'text',
			text: hideSecrets(content.toString())
		};
	};
}
