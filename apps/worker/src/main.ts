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
const MAX_REVIEWS = 3;

const dataDir = getDataDir(process.env.DATA_DIR);
const tempRoot = path.join(dataDir, 'temp');
const db = openDatabase(dataDir);
const runningJobs = new Set<Job>();

saveHeartbeat(db);
setInterval(() => saveHeartbeat(db), HEARTBEAT_MS);

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
	process.on(signal, () => {
		for (const job of runningJobs) {
			releaseJob(db, job);
		}
		process.exit(0);
	});
}

await cleanUp();
setInterval(() => {
	cleanUp().catch((error: unknown) => console.error('Cleaning up failed:', error));
}, CLEAN_MS);

console.log('Worker is ready');

await Promise.all(Array.from({ length: MAX_REVIEWS }, takeJobs));

async function cleanUp() {
	await cleanTemp(tempRoot);
	const { keepDays } = getSettings(db);
	if (keepDays !== null) {
		deleteOldReviews(db, keepDays);
	}
}

async function takeJobs() {
	// With an id of its own, a job that was lost during a long sleep can't run twice
	const workerId = randomUUID();
	for (;;) {
		const job = claimJob(db, workerId);
		if (!job) {
			await sleep(POLL_MS);
			continue;
		}
		runningJobs.add(job);
		await runJob(db, job, () => review(db, job, tempRoot));
		runningJobs.delete(job);
	}
}
