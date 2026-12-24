import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import {
	claimJob,
	deleteOldReviews,
	getDataDir,
	getSettings,
	HEARTBEAT_MS,
	openDatabase,
	releaseJob,
	saveHeartbeat,
	type Job
} from '@pr-review-map/db';
import { review, runJob } from './run-job.ts';
import { cleanTemp } from './clean-temp.ts';

const POLL_MS = 1000;
const CLEAN_MS = 60 * 60_000;

const dataDir = getDataDir(process.env.DATA_DIR);
const tempRoot = path.join(dataDir, 'temp');
const db = openDatabase(dataDir);
const workerId = randomUUID();
let currentJob: Job | undefined;

saveHeartbeat(db);
setInterval(() => saveHeartbeat(db), HEARTBEAT_MS);

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
	process.on(signal, () => {
		if (currentJob) {
			releaseJob(db, currentJob);
		}
		process.exit(0);
	});
}

await cleanUp();
setInterval(() => {
	cleanUp().catch((error: unknown) => console.error('Cleaning up failed:', error));
}, CLEAN_MS);

console.log('Worker is ready');

for (;;) {
	currentJob = claimJob(db, workerId);
	if (currentJob) {
		const job = currentJob;
		await runJob(db, job, () => review(db, job, tempRoot));
	} else {
		await sleep(POLL_MS);
	}
}

async function cleanUp() {
	await cleanTemp(tempRoot);
	const { keepDays } = getSettings(db);
	if (keepDays !== null) {
		deleteOldReviews(db, keepDays);
	}
}
