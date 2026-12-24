import { APP_HOST, APP_PORT } from './address.ts';

export function checkHost(host: string | null): 'allow' | 'redirect' | 'reject' {
	if (host === `${APP_HOST}:${APP_PORT}`) {
		return 'allow';
	}
	if (host === `localhost:${APP_PORT}`) {
		return 'redirect';
	}
	return 'reject';
}
