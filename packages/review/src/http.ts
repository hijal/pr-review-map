import { busyError, ModelError } from './model-error.ts';

// Node gives up on a silent answer after 5 minutes, so this stays just below that
const TIMEOUT_MS = 4.5 * 60_000;

const RECONNECT_MS = 60_000;

export type HttpAnswer = { status: number; headers: Headers; body: unknown };

export async function sendJson(
	url: string,
	{ headers, body }: { headers: Record<string, string>; body?: unknown }
): Promise<HttpAnswer> {
	try {
		const response = await fetch(url, {
			method: body === undefined ? 'GET' : 'POST',
			headers: { 'content-type': 'application/json', ...headers },
			body: JSON.stringify(body),
			// A redirect could send the key to another address
			redirect: 'error',
			signal: AbortSignal.timeout(TIMEOUT_MS)
		});
		return {
			status: response.status,
			headers: response.headers,
			body: parseJson(await response.text())
		};
	} catch (error) {
		if (error instanceof DOMException && error.name === 'TimeoutError') {
			throw busyError('The model did not answer in time');
		}
		// Only a failed connection has a code. A refused redirect doesn't
		if (error instanceof TypeError && error.cause instanceof Error && 'code' in error.cause) {
			throw new ModelError('no-connection', `No connection: ${String(error.cause.code)}`, {
				retryAt: new Date(Date.now() + RECONNECT_MS)
			});
		}
		throw error;
	}
}

function parseJson(text: string): unknown {
	try {
		return JSON.parse(text);
	} catch (error) {
		if (error instanceof SyntaxError) {
			return undefined;
		}
		throw error;
	}
}
