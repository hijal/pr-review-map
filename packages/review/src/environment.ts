import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

export type Environment = Record<string, string | undefined>;

// The same file that the start scripts load. Reading it again finds a new key without a restart
const ENV_FILE = '../../.env';

export function readEnvironment(file = ENV_FILE): Environment {
	if (!existsSync(file)) {
		return process.env;
	}
	const saved = Object.entries(parseEnv(readFileSync(file, 'utf8')));
	return { ...process.env, ...Object.fromEntries(saved.filter(([, value]) => value)) };
}
