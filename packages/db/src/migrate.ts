import { openDatabase } from './client.ts';
import { runMigrations } from './migrations.ts';

const db = openDatabase(process.env.DATA_DIR);
runMigrations(db);
db.$client.close();
