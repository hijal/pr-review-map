import { and, eq } from 'drizzle-orm';
import type { Database } from './client.ts';
import { prChecks } from './schema.ts';

export type PrCheck = typeof prChecks.$inferSelect;

export function getPrCheck(db: Database, repo: string, number: number): PrCheck | undefined {
	return db
		.select()
		.from(prChecks)
		.where(and(eq(prChecks.repo, repo), eq(prChecks.number, number)))
		.get();
}

export function savePrCheck(db: Database, check: PrCheck) {
	const { head, etag, checkedAt } = check;
	db.insert(prChecks)
		.values(check)
		.onConflictDoUpdate({
			target: [prChecks.repo, prChecks.number],
			set: { head, etag, checkedAt }
		})
		.run();
}
