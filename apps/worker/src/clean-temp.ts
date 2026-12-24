import { mkdir, readdir, rm } from 'node:fs/promises';
import path from 'node:path';

const OWNER = /^pr-(\d+)-/;

// A killed worker leaves its folder behind. The others belong to a review that is still running
export async function cleanTemp(tempRoot: string) {
	await mkdir(tempRoot, { recursive: true, mode: 0o700 });
	for (const name of await readdir(tempRoot)) {
		const owner = OWNER.exec(name);
		if (!owner || !isRunning(Number(owner[1]))) {
			await rm(path.join(tempRoot, name), { recursive: true, force: true });
		}
	}
}

function isRunning(processId: number) {
	try {
		// Signal 0 only checks that the process exists
		process.kill(processId, 0);
		return true;
	} catch (error) {
		// Any other error means that it exists but belongs to someone else
		return !(error instanceof Error && 'code' in error && error.code === 'ESRCH');
	}
}
