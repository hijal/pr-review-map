import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { defineConfig } from '@playwright/test';
import { APP_ORIGIN } from './src/lib/server/address.ts';

// Test workers load this file again and must get the same folder
process.env.E2E_DATA_DIR ??= mkdtempSync(path.join(tmpdir(), 'pr-review-map-e2e-'));

const widths = [360, 768, 1280];
const themes = ['light', 'dark'] as const;

export default defineConfig({
	testDir: 'e2e',
	workers: 1,
	forbidOnly: !!process.env.CI,
	reporter: 'list',
	use: { baseURL: APP_ORIGIN, channel: 'chrome', trace: 'retain-on-failure' },
	projects: widths.flatMap((width) =>
		themes.map((colorScheme) => ({
			name: `${width} ${colorScheme}`,
			use: { colorScheme, viewport: { width, height: 800 } }
		}))
	),
	webServer: {
		command: 'pnpm --filter @pr-review-map/db migrate && pnpm start',
		url: APP_ORIGIN,
		// Empty keys win over the ones in .env, so a test never sends a real request
		env: { DATA_DIR: process.env.E2E_DATA_DIR, GEMINI_API_KEY: '', OPENROUTER_API_KEY: '' }
	}
});
