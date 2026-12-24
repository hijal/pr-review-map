import { execFileSync } from 'node:child_process';
import {
	mkdirSync,
	mkdtempSync,
	readdirSync,
	renameSync,
	rmSync,
	symlinkSync,
	writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MissingCommitError, withCollectedChange, type CollectedChange } from './collect.ts';

const PASSWORD = 'dummy-pass-123';
const CALLER = "import './old-caller.ts';\nsaveNote(text, name);\n";
const lines = (count: number) => Array.from({ length: count }, (_, i) => `line ${i}\n`).join('');

let root: string;
let repo: string;
let base: string;
let head: string;

const git = (...args: string[]) =>
	execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', ...args], {
		cwd: repo
	})
		.toString()
		.trim();

const write = (name: string, content: string | Buffer) => {
	mkdirSync(path.dirname(path.join(repo, name)), { recursive: true });
	writeFileSync(path.join(repo, name), content);
};

const commit = (message: string) => {
	git('add', '-A');
	git('commit', '-qm', message);
	return git('rev-parse', 'HEAD');
};

beforeAll(() => {
	root = mkdtempSync(path.join(tmpdir(), 'collect-'));
	repo = path.join(root, 'repo');
	mkdirSync(repo);
	git('init', '-q', '-b', 'main');
	git('config', 'uploadpack.allowFilter', 'true');
	git('config', 'uploadpack.allowAnySHA1InWant', 'true');

	write('old name.ts', lines(20));
	write('gone.ts', lines(3));
	write('changed.ts', lines(5));
	write('untouched.ts', 'export {};\n');
	write('caller.ts', CALLER);
	write('other.ts', 'saveNotes();\n');
	write('node_modules/x/index.js', 'saveNote();\n');
	write('notes.md', 'saveNote\n');
	base = commit('base');

	git('checkout', '-q', '--detach');
	renameSync(path.join(repo, 'old name.ts'), path.join(repo, 'new\tnäme.ts'));
	rmSync(path.join(repo, 'gone.ts'));
	write('changed.ts', `${lines(5)}const password = '${PASSWORD}';\n`);
	write('disguised.ts', '// -----BEGIN PRIVATE KEY-----\nrun(input);\n');
	write('image.png', Buffer.from([1, 0, 2, 0]));
	write('copies/a.txt', 'same\n');
	write('copies/b.txt', 'same\n');
	write('.env', `PASSWORD=${PASSWORD}\n`);
	symlinkSync('/etc/passwd', path.join(repo, 'link'));
	head = commit('change');
	write('changed.ts', 'pushed later\n');
	git('update-ref', 'refs/pull/7/head', commit('newer commit'));

	git('checkout', '-q', 'main');
	write('only-on-main.ts', 'later\n');
	commit('main moved on');
});

afterAll(() => {
	rmSync(root, { recursive: true });
});

function collect<T>(work: (change: CollectedChange) => Promise<T>, overrides = {}) {
	return withCollectedChange(
		{
			repoUrl: `file://${repo}`,
			base,
			head,
			tempRoot: path.join(root, 'temp'),
			gitConfig: { 'protocol.file.allow': 'always' },
			...overrides
		},
		work
	);
}

describe('withCollectedChange', () => {
	it('lists what the pull request changed since the merge base', async () => {
		const files = await collect((change) => Promise.resolve(change.files));
		const text = { binary: false, deleted: 0 };
		expect(files.toSorted((a, b) => (a.path < b.path ? -1 : 1))).toEqual([
			{ path: '.env', status: 'added', ...text, added: 1 },
			{ path: 'changed.ts', status: 'modified', ...text, added: 1 },
			{ path: 'copies/a.txt', status: 'added', ...text, added: 1 },
			{ path: 'copies/b.txt', status: 'added', ...text, added: 1, identicalTo: 'copies/a.txt' },
			{ path: 'disguised.ts', status: 'added', ...text, added: 2 },
			{ path: 'gone.ts', status: 'deleted', ...text, added: 0, deleted: 3 },
			{ path: 'image.png', status: 'added', binary: true, added: 0, deleted: 0 },
			{ path: 'link', status: 'added', ...text, added: 1 },
			{ path: 'new\tnäme.ts', oldPath: 'old name.ts', status: 'renamed', ...text, added: 0 }
		]);
	});

	it('reads files from the head commit without showing secrets', async () => {
		await collect(async ({ readFile }) => {
			expect(await readFile('changed.ts')).toEqual({
				kind: 'text',
				text: `${lines(5)}const password = '[hidden]';\n`
			});
			expect(await readFile('untouched.ts')).toEqual({ kind: 'text', text: 'export {};\n' });
			expect(await readFile('.env')).toEqual({ kind: 'secret' });
			expect(await readFile('image.png')).toEqual({ kind: 'binary' });
		});
	});

	it('never follows a link or leaves the repository', async () => {
		await collect(async ({ readFile }) => {
			expect(await readFile('link')).toEqual({ kind: 'symlink', text: '/etc/passwd' });
			for (const outside of ['../repo/changed.ts', '/etc/passwd', 'only-on-main.ts', 'gone.ts']) {
				expect(await readFile(outside)).toEqual({ kind: 'missing' });
			}
		});
	});

	it('shows changed lines with their numbers and without secrets', async () => {
		await collect(async ({ files, readChange }) => {
			const show = async (path: string) => {
				const file = files.find((item) => item.path === path);
				if (!file) {
					throw new Error(`${path} is not in the list`);
				}
				return readChange(file);
			};
			expect(await show('changed.ts')).toEqual({
				kind: 'text',
				text: [
					'@@',
					'     1| line 0',
					'     2| line 1',
					'     3| line 2',
					'     4| line 3',
					'     5| line 4',
					"+    6| const password = '[hidden]';"
				].join('\n')
			});
			expect(await show('gone.ts')).toEqual({
				kind: 'text',
				text: '@@\n-     | line 0\n-     | line 1\n-     | line 2'
			});
			expect(await show('new\tnäme.ts')).toEqual({ kind: 'text', text: '' });
			expect(await show('disguised.ts')).toEqual({
				kind: 'text',
				text: '@@\n+    1| // [hidden]\n+    2| [hidden]',
				hasHiddenKey: true
			});
			expect(await show('image.png')).toEqual({ kind: 'binary' });
			expect(await show('.env')).toEqual({ kind: 'secret' });
		});
	});

	it('says when the commit no longer exists', async () => {
		await expect(collect(() => Promise.resolve(), { head: '1'.repeat(40) })).rejects.toBeInstanceOf(
			MissingCommitError
		);
	});

	it('removes the temporary folder, also after a failure', async () => {
		await expect(collect(() => Promise.reject(new Error('stop')))).rejects.toThrow('stop');
		expect(readdirSync(path.join(root, 'temp'))).toEqual([]);
	});

	it('finds unchanged code files that use a name', async () => {
		await collect(async ({ findUses }) => {
			expect(await findUses(['saveNote', 'old-caller'])).toEqual({
				files: [{ path: 'caller.ts', names: ['saveNote', 'old-caller'], text: CALLER }],
				isPartial: false
			});
		});
	});

	it('refuses a commit id that looks like an option', async () => {
		await expect(
			collect(() => Promise.resolve(), { base: '--upload-pack=touch x' })
		).rejects.toThrow('full commit ids');
	});

	it('refuses local repositories unless a test allows them', async () => {
		await expect(collect(() => Promise.resolve(), { gitConfig: {} })).rejects.toThrow(
			"transport 'file' not allowed"
		);
	});
});
