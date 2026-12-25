import type { Handle } from '@sveltejs/kit/hooks';
import { baseLocale, getTextDirection } from '#lib/paraglide/runtime.js';

export const handle: Handle = ({ event, resolve }) =>
	resolve(event, {
		transformPageChunk: ({ html }) =>
			html
				.replace('%paraglide.lang%', baseLocale)
				.replace('%paraglide.dir%', getTextDirection(baseLocale))
				.replace('%app.theme%', 'system')
	});
