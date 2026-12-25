import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';
import { readEnvironment } from './environment.ts';

afterEach(() => {
	vi.unstubAllEnvs();
});

it('finds a key that was added after the start', () => {
	const folder = mkdtempSync(path.join(tmpdir(), 'pr-review-map-'));
	const file = path.join(folder, '.env');
	vi.stubEnv('OLD_API_KEY', 'old');
	expect(readEnvironment(file).NEW_API_KEY).toBeUndefined();

	writeFileSync(file, 'NEW_API_KEY=new\nOLD_API_KEY=\n');
	expect(readEnvironment(file)).toMatchObject({ NEW_API_KEY: 'new', OLD_API_KEY: 'old' });
	rmSync(folder, { recursive: true });
});
