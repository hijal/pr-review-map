import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import path from 'node:path';
import { listChangedFiles, type ChangedFile } from './changed-files.ts';
import { createFileReader, listTree, type FileContent } from './file-reader.ts';
import { Git } from './git.ts';
import { readChange, type ReadFile } from './change-text.ts';
import { findUses, type Uses } from './find-uses.ts';

export type CollectedChange = {
	files: ChangedFile[];
	readFile: ReadFile;
	readBaseFile: ReadFile;
	readChange: (file: ChangedFile) => Promise<FileContent>;
	// Looks for whole words in the unchanged code files
	findUses: (names: string[]) => Promise<Uses>;
};

export type CollectOptions = {
	repoUrl: string;
	base: string;
	head: string;
	tempRoot: string;
	token?: string;
	gitConfig?: Record<string, string>;
};

export class MissingCommitError extends Error {}

const COMMIT_ID = /^[0-9a-f]{40}$/;

// The temporary folder only exists while `work` runs
export async function withCollectedChange<T>(
	options: CollectOptions,
	work: (change: CollectedChange) => Promise<T>
) {
	const { repoUrl, base, head, tempRoot, token, gitConfig } = options;
	if (!COMMIT_ID.test(base) || !COMMIT_ID.test(head)) {
		throw new Error('Expected full commit ids');
	}

	await mkdir(tempRoot, { recursive: true, mode: 0o700 });
	// The process id tells the worker's cleanup that the folder is in use
	const folder = await mkdtemp(path.join(tempRoot, `pr-${process.pid}-`));
	try {
		const git = new Git(folder, token, gitConfig);
		await git.run(['init', '--bare', '--quiet']);
		await git.run(['remote', 'add', 'origin', repoUrl]);
		await fetchCommits(git, base, head);

		const files = await listChangedFiles(git, base, head);
		const tree = await listTree(git, head);
		const readFile = createFileReader(git, tree);
		const readBaseFile = createFileReader(git, await listTree(git, base));
		return await work({
			files,
			readFile,
			readBaseFile,
			readChange: (file) => readChange(git, { base, head }, { readBaseFile, readFile }, file),
			findUses: (names) => findUses(git, tree, new Set(files.map((file) => file.path)), names)
		});
	} finally {
		await rm(folder, { recursive: true, force: true });
	}
}

// By id, so a commit that is pushed during the review changes nothing
async function fetchCommits(git: Git, base: string, head: string) {
	try {
		await git.run([
			'fetch',
			'--quiet',
			'--depth=1',
			'--filter=blob:none',
			'--no-tags',
			'origin',
			base,
			head
		]);
	} catch (error) {
		if (error instanceof Error && error.message.includes('not our ref')) {
			throw new MissingCommitError('GitHub no longer has the commit of this review', {
				cause: error
			});
		}
		throw error;
	}
}
