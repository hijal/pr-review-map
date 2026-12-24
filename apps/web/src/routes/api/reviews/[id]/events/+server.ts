import { getReview, isWorkerRunning } from '@pr-review-map/db';
import { getDatabase } from '#lib/server/database.ts';
import { HTTP_STATUS } from '#lib/server/http-status.ts';
import type { RequestHandler } from './$types';

const CHECK_MS = 1000;

// The worker is another process, so this looks for its changes in the database
export const GET: RequestHandler = ({ params }) => {
	if (!readProgress(params.id)) {
		return new Response(null, { status: HTTP_STATUS.NOT_FOUND });
	}

	let timer: NodeJS.Timeout;
	const stream = new ReadableStream<string>({
		start(controller) {
			let last = '';
			const check = () => {
				const progress = readProgress(params.id);
				const current = JSON.stringify(progress);
				if (progress && current !== last) {
					last = current;
					controller.enqueue(`data: ${current}\n\n`);
				}
				if (!progress || progress.status === 'ready') {
					clearInterval(timer);
					controller.close();
				}
			};
			timer = setInterval(check, CHECK_MS);
			check();
		},
		cancel() {
			clearInterval(timer);
		}
	});
	return new Response(stream.pipeThrough(new TextEncoderStream()), {
		headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store' }
	});
};

function readProgress(id: string) {
	const db = getDatabase();
	const review = getReview(db, id);
	if (!review) {
		return undefined;
	}
	const { status, step, stepDone, stepTotal, error, retryAt } = review;
	return { status, step, stepDone, stepTotal, error, retryAt, workerRunning: isWorkerRunning(db) };
}
