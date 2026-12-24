import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { expect, it } from 'vitest';
import { cleanTemp } from './clean-temp.ts';

it('removes only folders that were left behind', async () => {
	const root = mkdtempSync(path.join(tmpdir(), 'clean-'));
	const { pid: endedProcess } = spawnSync(process.execPath, ['--version']);
	const inUse = `pr-${process.pid}-abc`;
	for (const name of [inUse, `pr-${endedProcess}-abc`, 'pr-abc']) {
		mkdirSync(path.join(root, name));
	}

	await cleanTemp(root);
	expect(readdirSync(root)).toEqual([inUse]);
	rmSync(root, { recursive: true });
});
