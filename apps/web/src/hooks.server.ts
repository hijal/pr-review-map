import { sequence, type Handle, type ServerInit } from '@sveltejs/kit/hooks';
import { getTextDirection } from '#lib/paraglide/runtime.js';
import { paraglideMiddleware } from '#lib/paraglide/server.js';
import { checkHost } from '#lib/server/host.ts';
import { HTTP_STATUS } from '#lib/server/http-status.ts';
import { APP_ORIGIN } from '#lib/server/address.ts';
import { getDatabase } from '#lib/server/database.ts';
import { parseTheme, THEME_COOKIE } from '#lib/theme.ts';

const handleHost: Handle = ({ event, resolve }) => {
	const result = checkHost(event.request.headers.get('host'));

	if (result === 'redirect') {
		return new Response(null, {
			status: HTTP_STATUS.TEMPORARY_REDIRECT,
			headers: { location: `${APP_ORIGIN}${event.url.pathname}${event.url.search}` }
		});
	}
	if (result === 'reject') {
		return new Response('Unknown host', { status: HTTP_STATUS.FORBIDDEN });
	}
	return resolve(event);
};

const handleParaglide: Handle = ({ event, resolve }) => {
	const theme = parseTheme(event.cookies.get(THEME_COOKIE));
	return paraglideMiddleware(event.request, ({ request, locale }) => {
		return resolve(
			{ ...event, request },
			{
				transformPageChunk: ({ html }) =>
					html
						.replace('%paraglide.lang%', locale)
						.replace('%paraglide.dir%', getTextDirection(locale))
						.replace('%app.theme%', theme)
			}
		);
	});
};

export const handle: Handle = sequence(handleHost, handleParaglide);

export const init: ServerInit = () => {
	getDatabase();
};
