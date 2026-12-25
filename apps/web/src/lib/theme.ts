export const THEME_COOKIE = 'theme';
export const THEMES = ['system', 'light', 'dark'] as const;

export type Theme = (typeof THEMES)[number];

export function parseTheme(value: string | null | undefined): Theme {
	return THEMES.find((theme) => theme === value) ?? 'system';
}

export function nextTheme(current: Theme): Theme {
	return THEMES[(THEMES.indexOf(current) + 1) % THEMES.length];
}

export function readThemeCookie(cookieHeader: string): Theme {
	for (const part of cookieHeader.split(';')) {
		const [name, ...rest] = part.trim().split('=');
		if (name === THEME_COOKIE) {
			return parseTheme(rest.join('='));
		}
	}
	return 'system';
}
