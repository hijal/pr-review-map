import { z } from 'zod';
import { ReviewResult, SCHEMA_VERSION } from './review-result.ts';

export type ReviewIssue = { path: string; message: string };

export type ParsedReview =
	| { ok: true; review: ReviewResult }
	| { ok: false; reason: 'not-json' | 'unknown-version' | 'invalid'; issues: ReviewIssue[] };

const versioned = z.object({ schemaVersion: z.unknown().optional() });

export function parseReview(json: string): ParsedReview {
	let data: unknown;
	try {
		data = JSON.parse(json);
	} catch (error) {
		if (error instanceof SyntaxError) {
			return { ok: false, reason: 'not-json', issues: [{ path: '', message: error.message }] };
		}
		throw error;
	}

	const version = versioned.safeParse(data);
	if (version.success && version.data.schemaVersion !== SCHEMA_VERSION) {
		const found = JSON.stringify(version.data.schemaVersion) ?? 'missing';
		return {
			ok: false,
			reason: 'unknown-version',
			issues: [
				{
					path: 'schemaVersion',
					message: `This app reads version ${SCHEMA_VERSION}, but the file's version is ${found}`
				}
			]
		};
	}

	const result = ReviewResult.safeParse(data);
	if (!result.success) {
		return {
			ok: false,
			reason: 'invalid',
			issues: result.error.issues.map((issue) => ({
				path: z.core.toDotPath(issue.path),
				message: issue.message
			}))
		};
	}
	return { ok: true, review: result.data };
}
