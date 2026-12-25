import { describe, expect, it } from 'vitest';
import { hasPrivateKey, hideSecrets, isSecretFile } from './redact.ts';

describe('isSecretFile', () => {
	it.each(['.env', 'app/.env.production', 'certs/server.pem', 'home/.ssh/id_rsa', '.npmrc'])(
		'skips %s',
		(path) => {
			expect(isSecretFile(path)).toBe(true);
		}
	);

	it.each(['.env.example', 'src/environment.ts', 'docs/pem.md', 'src/credentials/index.ts'])(
		'reads %s',
		(path) => {
			expect(isSecretFile(path)).toBe(false);
		}
	);
});

describe('hideSecrets', () => {
	it.each([
		["const password = 'hunter2!';", "const password = '[hidden]';"],
		['{ "apiKey": "abcd-1234" }', '{ "apiKey": "[hidden]" }'],
		['+DB_PASSWORD=s3cretValue', '+DB_PASSWORD=[hidden]'],
		['  client_secret: a1b2c3d4e5', '  client_secret: [hidden]'],
		['postgres://app:hunter2@db/main', 'postgres://app:[hidden]@db/main'],
		['redis://:hunter2@cache:6379', 'redis://:[hidden]@cache:6379'],
		[`password = "it's-hunter2"`, 'password = "[hidden]"'],
		[String.raw`password = "ab\"hunter2"`, 'password = "[hidden]"'],
		[String.raw`password = 'hunter2\'`, "password = '[hidden]'"],
		[`https://hooks.slack.com/services/${'a1/'.repeat(10)}`, '[hidden]'],
		[`Authorization: Bearer ${'a1'.repeat(10)}`, 'Authorization: Bearer [hidden]'],
		[`see ghp_${'a1'.repeat(18)} here`, 'see [hidden] here'],
		[`jwt eyJ${'a1'.repeat(8)}.eyJ${'b2'.repeat(8)}.c3-d4 end`, 'jwt [hidden] end']
	])('hides the value in %s', (text, expected) => {
		expect(hideSecrets(text)).toBe(expected);
	});

	it.each([
		'const token = getToken(request);',
		'password: string;',
		'if (token === undefined) {',
		'const maxTokens = 4000;',
		'const secret = `${prefix}-name`;',
		`const token = "a" + 'b' + "c";`
	])('leaves %s alone', (text) => {
		expect(hideSecrets(text)).toBe(text);
	});

	it.each(['RSA PRIVATE KEY', 'PGP PRIVATE KEY BLOCK'])(
		'hides a %s and keeps its lines',
		(name) => {
			const key = `-----BEGIN ${name}-----\nabc\ndef\n-----END ${name}-----`;
			expect(hideSecrets(`before\n${key}\nafter`).split('\n')).toEqual([
				'before',
				...Array<string>(4).fill('[hidden]'),
				'after'
			]);
		}
	);

	it('keeps empty lines after a value', () => {
		expect(hideSecrets('API_KEY=abc12345\n\nnext')).toBe('API_KEY=[hidden]\n\nnext');
	});

	it('stays fast on text made to slow it down', () => {
		expect(hideSecrets('eyJ-'.repeat(100_000))).toBe('[hidden]');
	});
});

it('notices the start of a private key, also without its end', () => {
	expect(hasPrivateKey('// -----BEGIN PRIVATE KEY-----\nrun(input);')).toBe(true);
	expect(hasPrivateKey('const privateKey = readKey();')).toBe(false);
});
