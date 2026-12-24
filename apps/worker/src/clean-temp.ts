import { mkdir, readdir, rm, stat } from 'node:fs/promises';
import path from 'node:path';

const MAX_AGE_MS = 60 * 60_000;

// A killed worker leaves its folder behind, and newer ones may belong to another worker
export async function cleanTemp(tempRoot: string, now = Date.now()) {
	await mkdir(tempRoot, { recursive: true, mode: 0o700 });
	for (const name of await readdir(tempRoot)) {
		const folder = path.join(tempRoot, name);
		const { mtimeMs } = await stat(folder);
		if (now - mtimeMs > MAX_AGE_MS) {
			await rm(folder, { recursive: true, force: true });
		}
	}
}
