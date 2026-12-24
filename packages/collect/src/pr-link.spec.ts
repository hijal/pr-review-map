import { expect, it } from 'vitest';
import { parsePrLink } from './pr-link.ts';

it.each([
	'https://github.com/owner/some.repo/pull/12',
	' https://github.com/owner/some.repo/pull/12/files?w=1#diff '
])('reads %s', (link) => {
	expect(parsePrLink(link)).toEqual({ owner: 'owner', repo: 'some.repo', number: 12 });
});

it.each([
	'http://github.com/owner/repo/pull/12',
	'https://github.com.evil.example/owner/repo/pull/12',
	'https://user@evil.example/github.com/owner/repo/pull/12',
	'https://github.com/owner/repo/issues/12',
	'https://github.com/--upload-pack=x/re%20po/pull/12',
	'https://github.com/owner/repo/pull/0',
	'owner/repo#12'
])('refuses %s', (link) => {
	expect(parsePrLink(link)).toBeUndefined();
});
