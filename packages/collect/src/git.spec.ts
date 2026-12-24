import { execFile } from 'node:child_process';
import { expect, it, vi } from 'vitest';
import { Git } from './git.ts';

vi.mock('node:child_process', () => ({
	execFile: vi.fn((_file, _args, _options, done: (error: null, result: object) => void) => {
		done(null, { stdout: Buffer.from('') });
	})
}));

it('keeps the token out of the command line', async () => {
	await new Git('.', 'dummy-token').run(['fetch', 'origin']);
	const [file, args, options] = vi.mocked(execFile).mock.calls[0];
	const login = Buffer.from('x-access-token:dummy-token').toString('base64');
	expect(JSON.stringify([file, args])).not.toMatch(/dummy-token|eC1hY2Nlc3/);
	expect(Object.values(options?.env ?? {})).toContain(`Authorization: Basic ${login}`);
});
