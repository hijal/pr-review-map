import { execFile } from 'node:child_process';
import { devNull } from 'node:os';
import { promisify } from 'node:util';

const run = promisify(execFile);

const TIMEOUT_MS = 2 * 60_000;
export const MAX_OUTPUT_BYTES = 64 * 1024 * 1024;

const SAFE_CONFIG: Record<string, string> = {
	'core.hooksPath': devNull,
	'core.fsmonitor': 'false',
	'protocol.file.allow': 'never',
	'submodule.recurse': 'false',
	'fetch.recurseSubmodules': 'false'
};

export class Git {
	#folder: string;
	#env: NodeJS.ProcessEnv;

	constructor(folder: string, token?: string, extraConfig: Record<string, string> = {}) {
		this.#folder = folder;
		const config = { ...SAFE_CONFIG, ...extraConfig };
		if (token) {
			// In the environment, because command lines are visible to other programs
			const login = Buffer.from(`x-access-token:${token}`).toString('base64');
			config['http.https://github.com/.extraHeader'] = `Authorization: Basic ${login}`;
		}
		this.#env = createEnv(config);
	}

	async run(args: string[], input?: string) {
		const running = run('git', args, {
			cwd: this.#folder,
			env: this.#env,
			encoding: 'buffer',
			timeout: TIMEOUT_MS,
			maxBuffer: MAX_OUTPUT_BYTES
		});
		if (input !== undefined) {
			const { stdin } = running.child;
			// When git stops early, its exit code already says so
			stdin?.on('error', () => undefined);
			stdin?.end(input);
		}
		const { stdout } = await running;
		return stdout;
	}
}

function createEnv(config: Record<string, string>) {
	const env: NodeJS.ProcessEnv = {
		...Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_'))),
		GIT_CONFIG_NOSYSTEM: '1',
		GIT_CONFIG_GLOBAL: devNull,
		GIT_TERMINAL_PROMPT: '0',
		GIT_LFS_SKIP_SMUDGE: '1',
		GIT_CONFIG_COUNT: String(Object.keys(config).length)
	};
	Object.entries(config).forEach(([key, value], index) => {
		env[`GIT_CONFIG_KEY_${index}`] = key;
		env[`GIT_CONFIG_VALUE_${index}`] = value;
	});
	return env;
}
