<script lang="ts">
	import { HTTP_STATUS, type AiSetup } from '@pr-review-map/core';
	import type { ModelList, ModelTest } from '@pr-review-map/review';
	import { onMount } from 'svelte';
	import Button from '#lib/components/Button.svelte';
	import Panel from '#lib/components/Panel.svelte';
	import Checkbox from '#lib/components/settings/Checkbox.svelte';
	import NumberField from '#lib/components/settings/NumberField.svelte';
	import TextField from '#lib/components/settings/TextField.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { problemNotices } from '#lib/problem-notices.ts';
	import type { ModelTestAnswer } from '#lib/settings-api.ts';

	type Props = {
		sectionId?: string;
		spaced?: boolean;
		ai: AiSetup | null;
		monthlyCostLimit: number;
		testRequests: number;
	};

	let {
		sectionId,
		spaced = true,
		ai = $bindable(),
		monthlyCostLimit = $bindable(),
		testRequests
	}: Props = $props();
	const id = $props.id();

	const testRows: { key: Exclude<keyof ModelTest, 'canUseTools'>; label: () => string }[] = [
		{ key: 'structured', label: m.test_structured },
		{ key: 'fileReader', label: m.test_file_reader },
		{ key: 'planted', label: m.test_planted },
		{ key: 'language', label: m.test_language }
	];

	let list = $state<ModelList>();
	let listProblem = $state('');
	let loading = $state(false);
	let testing = $state(false);
	let test = $state<ModelTest>();
	let problem = $state('');

	onMount(() => {
		if (ai) {
			void loadModels(ai);
		}
	});

	function add() {
		ai = {
			provider: '',
			model: '',
			baseUrl: '',
			keyName: '',
			requestsPerMinute: 20,
			requestsPerDay: 50,
			allowPrivate: false
		};
	}

	function remove() {
		ai = null;
		clearModels();
	}

	function clearModels() {
		list = undefined;
		listProblem = '';
		clearTest();
	}

	async function loadModels({ baseUrl, keyName }: AiSetup) {
		clearModels();
		loading = true;
		try {
			const response = await fetch('/api/settings/models', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ baseUrl, keyName })
			});
			if (response.status === HTTP_STATUS.BAD_REQUEST) {
				listProblem = m.ai_invalid();
				return;
			}
			if (!response.ok) {
				throw new Error(`The app answered ${response.status}`);
			}
			list = (await response.json()) as ModelList;
			if (!list.ok) {
				const problems: Record<typeof list.reason, () => string> = {
					'missing-key': () => m.key_missing({ name: keyName }),
					refused: m.model_list_refused,
					failed: m.model_list_failed
				};
				listProblem = problems[list.reason]();
			}
		} catch {
			listProblem = m.model_list_failed();
		} finally {
			loading = false;
		}
	}

	function clearTest() {
		test = undefined;
		problem = '';
	}

	async function runTest() {
		clearTest();
		testing = true;
		try {
			const response = await fetch('/api/settings/test-model', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(ai)
			});
			if (response.status === HTTP_STATUS.BAD_REQUEST) {
				problem = m.ai_invalid();
				return;
			}
			if (!response.ok) {
				throw new Error(`The app answered ${response.status}`);
			}
			const answer = (await response.json()) as ModelTestAnswer;
			if (answer.ok) {
				test = answer.test;
			} else {
				problem = describe(answer);
			}
		} catch {
			problem = m.problem_unexpected();
		} finally {
			testing = false;
		}
	}

	function describe({ problem, retryAt }: Extract<ModelTestAnswer, { ok: false }>) {
		const reason = problemNotices[problem].title();
		if (!retryAt) {
			return reason;
		}
		const time = new Date(retryAt).toLocaleString(getLocale(), {
			dateStyle: 'medium',
			timeStyle: 'short'
		});
		return `${reason}. ${m.start_after({ time })}`;
	}

	function answerLabel(passed: boolean | null) {
		if (passed === null) {
			return m.test_unknown();
		}
		return passed ? m.test_yes() : m.test_no();
	}
</script>

<Panel title={m.ai_title()} description={m.ai_help()} {sectionId} {spaced}>
	{#if ai}
		{const setup = $derived(ai)}
		<div class="grid gap-4 sm:grid-cols-2">
			<TextField
				label={m.ai_name()}
				pattern="[a-z0-9][a-z0-9\-]*"
				maxlength={50}
				bind:value={ai.provider}
			/>
			<TextField
				label={m.ai_url()}
				type="url"
				pattern="https://.+"
				maxlength={500}
				bind:value={ai.baseUrl}
				oninput={clearModels}
			/>
			<TextField
				label={m.ai_key()}
				pattern="[A-Z][A-Z0-9_]*_API_KEY"
				maxlength={99}
				bind:value={ai.keyName}
				oninput={clearModels}
			/>
			<div class="flex items-end">
				<Button
					type="button"
					disabled={loading || !ai.baseUrl.trim() || !ai.keyName.trim()}
					onclick={() => loadModels(setup)}
				>
					{loading ? m.model_loading() : m.model_load()}
				</Button>
			</div>
		</div>
		<p class="mt-2.5 text-xs text-muted">{m.ai_hint()}</p>
		<div role="status">
			{#if listProblem}
				<p class="animate-reveal mt-2 text-sm font-medium wrap-anywhere text-accent">
					{listProblem}
				</p>
			{:else if list?.ok}
				<p class="mt-2 text-sm text-muted">{m.model_found({ count: list.models.length })}</p>
			{/if}
		</div>

		<div class="mt-4 flex flex-wrap items-end gap-3">
			<div class="min-w-0 flex-1 basis-56">
				<TextField
					label={m.model_name()}
					maxlength={200}
					list="{id}-models"
					bind:value={ai.model}
					oninput={clearTest}
				/>
			</div>
			<datalist id="{id}-models">
				{#each list?.ok ? list.models : [] as model (model)}
					<option value={model}></option>
				{/each}
			</datalist>
			<Button type="button" disabled={testing || !ai.model.trim()} onclick={runTest}>
				{m.model_test()}
			</Button>
		</div>
		<p class="mt-2.5 text-xs text-muted">{m.model_test_help({ count: testRequests })}</p>

		<div role="status" class={testing || problem || test ? 'mt-3.5' : ''}>
			{#if testing}
				<p class="animate-reveal text-sm text-muted">{m.model_testing()}</p>
			{:else if problem}
				<p
					class="animate-reveal rounded-md border border-accent-line bg-accent-bg px-3.5 py-2.5 text-sm font-medium wrap-anywhere text-accent"
				>
					{m.model_test_failed()}: {problem}
				</p>
			{:else if test}
				<ul
					class="animate-reveal divide-y divide-line-subtle overflow-hidden rounded-lg border border-line bg-surface text-sm"
				>
					{#each testRows as { key, label } (key)}
						<li class="flex items-center justify-between gap-2 px-3.5 py-2.5">
							<span class="text-ink">{label()}</span>
							<span
								class={[
									'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold',
									test[key] === true
										? 'border-success-line bg-success-bg text-success'
										: test[key] === false
											? 'border-accent-line bg-accent-bg text-accent'
											: 'border-line bg-subtle text-muted'
								]}
							>
								{answerLabel(test[key])}
							</span>
						</li>
					{/each}
				</ul>
				{#if !test.canUseTools}
					<p class="mt-2 text-xs text-muted">{m.test_no_tools()}</p>
				{/if}
			{/if}
		</div>

		<div class="mt-4 grid gap-4 sm:grid-cols-2">
			<NumberField label={m.limit_per_minute()} required bind:value={ai.requestsPerMinute} />
			<NumberField label={m.limit_per_day()} required bind:value={ai.requestsPerDay} />
			<NumberField
				label={m.cost_limit()}
				min="0"
				step="0.01"
				required
				bind:value={monthlyCostLimit}
			/>
		</div>
		<div class="mt-4">
			<Checkbox label={m.ai_private()} bind:checked={ai.allowPrivate} />
		</div>
		<div class="mt-4">
			<Button type="button" variant="danger" onclick={remove}>{m.ai_remove()}</Button>
		</div>
	{:else}
		<p class="mb-3 text-sm text-muted">{m.ai_none()}</p>
		<Button type="button" onclick={add}>{m.ai_add()}</Button>
	{/if}
</Panel>
