import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { findGitHubToken } from '@pr-review-map/collect';
import { getSettings, isWorkerRunning } from '@pr-review-map/db';
import { checkKey, listProviders } from '@pr-review-map/review';
import { getDatabase } from '#lib/server/database.ts';
import type { ConnectionChecks } from '#lib/settings-api.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async () => {
	const db = getDatabase();
	const keys = listProviders(getSettings(db)).map(async (provider) => {
		const key = process.env[provider.keyName];
		const check = key ? await checkKey(provider, key) : { result: 'missing' as const };
		return { provider: provider.id, ...check };
	});
	const checks: ConnectionChecks = {
		git: await hasGit(),
		github: Boolean(await findGitHubToken()),
		worker: isWorkerRunning(db),
		keys: await Promise.all(keys)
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
