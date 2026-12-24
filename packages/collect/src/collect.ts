import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import path from 'node:path';
import { listChangedFiles, type ChangedFile } from './changed-files.ts';
import { createFileReader, type FileContent } from './file-reader.ts';
import { Git } from './git.ts';

export type CollectedChange = {
	files: ChangedFile[];
	readFile: (path: string) => Promise<FileContent>;
};

export type CollectOptions = {
	repoUrl: string;
	number: number;
	base: string;
	head: string;
	tempRoot: string;
	token?: string;
	gitConfig?: Record<string, string>;
};

const COMMIT_ID = /^[0-9a-f]{40}$/;

// The temporary folder only exists while `work` runs
export async function withCollectedChange<T>(
	options: CollectOptions,
	work: (change: CollectedChange) => Promise<T>
) {
	const { repoUrl, number, base, head, tempRoot, token, gitConfig } = options;
	if (!COMMIT_ID.test(base) || !COMMIT_ID.test(head)) {
		throw new Error('Expected full commit ids');
	}

	await mkdir(tempRoot, { recursive: true, mode: 0o700 });
	const folder = await mkdtemp(path.join(tempRoot, 'pr-'));
	try {
		const git = new Git(folder, token, gitConfig);
		await git.run(['init', '--bare', '--quiet']);
		await git.run(['remote', 'add', 'origin', repoUrl]);
		await git.run([
			'fetch',
			'--quiet',
			'--depth=1',
			'--filter=blob:none',
			'--no-tags',
			'origin',
			base,
			`refs/pull/${number}/head:refs/review/head`
		]);

		const fetched = (await git.run(['rev-parse', 'refs/review/head'])).toString().trim();
		if (fetched !== head) {
			throw new Error('The pull request got a new commit while it was being read');
		}

		return await work({
			files: await listChangedFiles(git, base, head),
			readFile: await createFileReader(git, head)
		});
	} finally {
		await rm(folder, { recursive: true, force: true });
	}
}
