import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { findGitHubToken } from '@pr-review-map/collect';
import { getSettings, isWorkerRunning } from '@pr-review-map/db';
import { getActiveProvider, type AiSetup } from '@pr-review-map/core';
import { listModels, readEnvironment } from '@pr-review-map/review';
import { getDatabase } from '#lib/server/database.ts';
import type { ConnectionChecks } from '#lib/settings-api.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async () => {
	const db = getDatabase();
	const ai = getActiveProvider(getSettings(db));
	const checks: ConnectionChecks = {
		git: await hasGit(),
		github: Boolean(await findGitHubToken()),
		worker: isWorkerRunning(db),
		ai: ai ? await checkAi(ai) : null
	};
	return Response.json(checks);
};

async function hasGit() {
	try {
		await promisify(execFile)('git', ['--version']);
		return true;
	} catch {
		return false;
	}
}

async function checkAi({ provider, baseUrl, keyName }: AiSetup) {
	const list = await listModels({ baseUrl, keyName }, readEnvironment());
	return { provider, keyName, result: list.ok ? ('works' as const) : list.reason };
}
