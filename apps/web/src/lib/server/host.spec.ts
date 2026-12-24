import { describe, expect, it } from 'vitest';
import { checkHost } from './host.ts';

describe('checkHost', () => {
	it('allows the app address', () => {
		expect(checkHost('127.0.0.1:5180')).toBe('allow');
	});

	it('redirects localhost', () => {
		expect(checkHost('localhost:5180')).toBe('redirect');
	});

	it.each(['evil.example:5180', '127.0.0.1:9999', 'localhost.evil.example:5180', null])(
		'rejects %s',
		(host) => {
			expect(checkHost(host)).toBe('reject');
		}
	);
});
