import { mkdirSync, mkdtempSync, readdirSync, rmSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { expect, it } from 'vitest';
import { cleanTemp } from './clean-temp.ts';

it('removes only folders that were left behind', async () => {
	const root = mkdtempSync(path.join(tmpdir(), 'clean-'));
	mkdirSync(path.join(root, 'old'));
	mkdirSync(path.join(root, 'new'));
	const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60_000);
	utimesSync(path.join(root, 'old'), twoHoursAgo, twoHoursAgo);

	await cleanTemp(root);
	expect(readdirSync(root)).toEqual(['new']);
	rmSync(root, { recursive: true });
});
