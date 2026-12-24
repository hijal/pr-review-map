import path from 'node:path';
import { createInterface } from 'node:readline/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import { parseArgs } from 'node:util';
import {
	findGitHubToken,
	getPrDetails,
	parsePrLink,
	withCollectedChange
} from '@pr-review-map/collect';
import { isFreeModel, type ModelChoice, type ReviewEstimate } from '@pr-review-map/core';
import {
	addUsage,
	canUseTools,
	getDataDir,
	getRequestLimits,
	getSettings,
	listUsageToday,
	openDatabase,
	reserveRequest
} from '@pr-review-map/db';
import { runMigrations } from '@pr-review-map/db/migrations';
import { createMeter, createModel, ModelError } from '@pr-review-map/review';
import { readExamples } from './examples.ts';
import { isScored, readRows, saveRows } from './results.ts';
import { countUsage, NotApprovedError, openRun, runExample } from './run.ts';
import { scoreRow } from './score.ts';

const FOLDER = new URL('../../../evals/', import.meta.url);
const FILES = { results: new URL('results.json', FOLDER), report: new URL('README.md', FOLDER) };
const LONGEST_WAIT_MS = 3 * 60_000;
const MAX_FAILURES = 3;
const LANGUAGES = ['en', 'bn'];

const HELP = `pnpm eval --provider openrouter --model name:free
  --verifier-provider, --verifier-model   another model for checking the findings
  --example     name in evals/examples.json (default: the first one)
  --language    en or bn (default: en)
  --runs        how many times (default: 1)
  --yes         don't ask before sending requests
pnpm eval --score   decide which findings are right`;

const { values } = parseArgs({
	options: {
		provider: { type: 'string' },
		model: { type: 'string' },
		'verifier-provider': { type: 'string' },
		'verifier-model': { type: 'string' },
		example: { type: 'string' },
		language: { type: 'string', default: 'en' },
		runs: { type: 'string', default: '1' },
		yes: { type: 'boolean', default: false },
		score: { type: 'boolean', default: false }
	}
});
const examples = readExamples(new URL('examples.json', FOLDER));

try {
	await (values.score ? score() : run());
} catch (error) {
	if (!(error instanceof ModelError || error instanceof NotApprovedError)) {
		throw error;
	}
	console.error(`Stopped: ${error.message}`);
	if (error instanceof ModelError) {
		const time = error.retryAt ? ` after ${error.retryAt.toLocaleString()}` : '';
		console.error(`Finished work is saved. Run the same command again${time}.`);
	}
	process.exitCode = 1;
}

async function run() {
	const { provider, model, language } = values;
	const runs = Number(values.runs);
	const example = values.example
		? examples.find((item) => item.name === values.example)
		: examples[0];
	const link = example && parsePrLink(example.link);
	const isValid = LANGUAGES.includes(language) && Number.isInteger(runs) && runs > 0;
	if (!provider || !model || !example || !link || !isValid) {
		console.log(HELP);
		process.exitCode = 1;
		return;
	}

	const dataDir = getDataDir(process.env.DATA_DIR);
	// The app's own database, so both count towards the same daily limit
	const db = openDatabase(dataDir);
	runMigrations(db);
	const settings = getSettings(db);
	const choice = { provider, model };
	const verifierChoice = {
		provider: values['verifier-provider'] ?? provider,
		model: values['verifier-model'] ?? model
	};
	for (const item of [choice, verifierChoice]) {
		if (!isFreeModel(item, settings)) {
			throw new NotApprovedError(
				`${nameModel(item)} may cost money, and only free models are allowed`
			);
		}
	}

	const token = await findGitHubToken();
	const details = await getPrDetails(link, token);
	if (details.isPrivate) {
		throw new Error('Examples must be public');
	}
	const { base, head } = example;
	const setup = {
		example: example.name,
		model: nameModel(choice),
		verifier: nameModel(verifierChoice),
		language
	};

	for (let index = 1; index <= runs; index++) {
		console.log(`Run ${index} of ${runs}: ${setup.model}, checked by ${setup.verifier}`);
		const open = openRun(path.join(dataDir, 'evals'), setup);
		if (open.run.requests > 0) {
			console.log(`Going on with a run that has used ${open.run.requests} requests`);
		}
		const createReviewer = (item: ModelChoice) => {
			const meter = createMeter(
				() => reserveRequest(db, item, settings),
				(usage) => addUsage(db, item, usage)
			);
			return {
				model: createModel(item, settings, process.env, countUsage(meter, open)),
				canUseTools: canUseTools(db, item)
			};
		};
		let isApproved = values.yes;
		const approve = async (estimate: ReviewEstimate) => {
			if (!isApproved) {
				const used = listUsageToday(db)
					.filter((row) => row.provider === provider)
					.reduce((sum, row) => sum + row.requests, 0);
				const limit = getRequestLimits(choice, settings)?.requestsPerDay;
				console.log(
					`Up to ${estimate.requests} requests, about ${estimate.tokens} tokens, free. Used today: ${used}${limit ? ` of ${limit}` : ''}`
				);
				isApproved = (await choose('Send them?', ['yes', 'no'])) === 'yes';
			}
			return isApproved;
		};

		const row = await retry(() =>
			withCollectedChange(
				{
					repoUrl: `https://github.com/${link.owner}/${link.repo}.git`,
					base,
					head,
					tempRoot: path.join(dataDir, 'temp'),
					token
				},
				(change) =>
					runExample({
						example,
						setup,
						details: { ...details, base, head },
						change,
						settings,
						analyzer: createReviewer(choice),
						verifier: createReviewer(verifierChoice),
						open,
						approve,
						onProgress: ({ step, done, total }) => console.log(`  ${step} ${done + 1}/${total}`)
					})
			)
		);
		saveRows([...readRows(FILES.results), row], FILES);
		console.log(
			`Saved: ${row.findings.length} findings, planted finding ${row.planted}, ${row.requests} requests`
		);
	}
	console.log('Now run pnpm eval --score to decide which findings are right');
}

async function score() {
	const rows = readRows(FILES.results);
	const waiting = rows.filter((row) => !isScored(row));
	for (const row of waiting) {
		const example = examples.find((item) => item.name === row.example);
		if (!example) {
			throw new Error(`${row.example} is not in examples.json`);
		}
		console.log(`\n${row.model}, ${row.date}`);
		await scoreRow(row, example, choose);
		saveRows(rows, FILES);
	}
	console.log(waiting.length === 0 ? 'Every run is scored' : 'Saved in evals/README.md');
}

// Waits for short limits, such as requests per minute or a busy model
async function retry<T>(work: () => Promise<T>): Promise<T> {
	for (let failures = 0; ;) {
		try {
			return await work();
		} catch (error) {
			if (!(error instanceof ModelError) || !error.retryAt) {
				throw error;
			}
			failures += error.isReset ? 0 : 1;
			const waitMs = error.retryAt.getTime() - Date.now();
			if (failures >= MAX_FAILURES || waitMs > LONGEST_WAIT_MS) {
				throw error;
			}
			console.log(`  ${error.message}. Trying again in ${Math.ceil(waitMs / 1000)} s`);
			await sleep(Math.max(waitMs, 0));
		}
	}
}

async function choose(question: string, choices: readonly string[]) {
	if (!process.stdin.isTTY) {
		throw new NotApprovedError('This needs an answer in the terminal');
	}
	const terminal = createInterface({ input: process.stdin, output: process.stdout });
	try {
		for (;;) {
			const answer = await terminal.question(`\n${question} (${choices.join('/')}) `);
			const match = choices.find((item) => answer !== '' && item.startsWith(answer.toLowerCase()));
			if (match) {
				return match;
			}
		}
	} finally {
		terminal.close();
	}
}

function nameModel({ provider, model }: ModelChoice) {
	return `${provider}/${model}`;
}
