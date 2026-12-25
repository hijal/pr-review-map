import { describe, expect, it } from 'vitest';
import { nextTheme, parseTheme, readThemeCookie } from './theme.ts';

describe('theme', () => {
	it('falls back to system for unknown values', () => {
		expect(parseTheme('dark')).toBe('dark');
		expect(parseTheme('light')).toBe('light');
		expect(parseTheme('system')).toBe('system');
		expect(parseTheme('sepia')).toBe('system');
		expect(parseTheme(undefined)).toBe('system');
	});

	it('cycles system -> light -> dark -> system', () => {
		expect(nextTheme('system')).toBe('light');
		expect(nextTheme('light')).toBe('dark');
		expect(nextTheme('dark')).toBe('system');
	});

	it('reads the theme from a cookie string', () => {
		expect(readThemeCookie('PARAGLIDE_LOCALE=en; theme=dark')).toBe('dark');
		expect(readThemeCookie('theme=light; other=1')).toBe('light');
		expect(readThemeCookie('other=1')).toBe('system');
	});
});
