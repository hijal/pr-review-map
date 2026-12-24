import { mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import Sqlite from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';

export type Database = ReturnType<typeof openDatabase>;

export function getDataDir(dataDir = path.join(homedir(), '.pr-review-map')) {
	if (!path.isAbsolute(dataDir)) {
		throw new Error(`DATA_DIR must be an absolute path, but is "${dataDir}"`);
	}
	return dataDir;
}

export function openDatabase(configuredDir?: string) {
	const dataDir = getDataDir(configuredDir);
	mkdirSync(dataDir, { recursive: true, mode: 0o700 });

	const client = new Sqlite(path.join(dataDir, 'reviews.db'));
	client.pragma('journal_mode = WAL');
	client.pragma('foreign_keys = ON');
	return drizzle({ client });
}
