import { DEFAULT_SETTINGS, Settings, type ModelChoice } from '@pr-review-map/core';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import type { Database } from './client.ts';
import { settings } from './schema.ts';
import { convertOldSettings } from './old-settings.ts';

const SETTINGS_KEY = 'settings';
const NO_TOOLS_KEY = 'models-without-tools';

const nameList = z.array(z.string());

export function getSettings(db: Database): Settings {
	const value = readValue(db, SETTINGS_KEY);
	return value === undefined ? DEFAULT_SETTINGS : Settings.parse(convertOldSettings(value));
}

export function saveSettings(db: Database, value: Settings) {
	writeValue(db, SETTINGS_KEY, value);
}

export function canUseTools(db: Database, choice: ModelChoice) {
	return !getModelsWithoutTools(db).includes(modelKey(choice));
}

export function saveCanUseTools(db: Database, choice: ModelChoice, canUse: boolean) {
	const others = getModelsWithoutTools(db).filter((key) => key !== modelKey(choice));
	writeValue(db, NO_TOOLS_KEY, canUse ? others : [...others, modelKey(choice)]);
}

function getModelsWithoutTools(db: Database) {
	const value = readValue(db, NO_TOOLS_KEY);
	return value === undefined ? [] : nameList.parse(value);
}

function modelKey({ provider, model }: ModelChoice) {
	return `${provider}/${model}`;
}

function readValue(db: Database, key: string) {
	return db.select().from(settings).where(eq(settings.key, key)).get()?.value;
}

function writeValue(db: Database, key: string, value: unknown) {
	db.insert(settings)
		.values({ key, value })
		.onConflictDoUpdate({ target: settings.key, set: { value } })
		.run();
}
