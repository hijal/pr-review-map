import { DATA_DIR } from '$app/env/private';
import { openDatabase, type Database } from '@pr-review-map/db';

let database: Database | undefined;

export function getDatabase() {
	database ??= openDatabase(DATA_DIR);
	return database;
}
