<script lang="ts">
	import { GEMINI, OPENROUTER, type ModelChoice } from '@pr-review-map/core';
	import type { ModelTest } from '@pr-review-map/review';
	import Button from '#lib/components/Button.svelte';
	import Select from '#lib/components/Select.svelte';
	import TextField from '#lib/components/settings/TextField.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { problemNotices } from '#lib/problem-notices.ts';
	import type { ModelTestAnswer } from '#lib/settings-api.ts';

	type Props = {
		title: string;
		help?: string;
		choice: ModelChoice | null;
		providers: string[];
		geminiModels: string[];
		testRequests: number;
	};

	let {
		title,
		help,
		choice = $bindable(),
		providers,
		geminiModels,
		testRequests
	}: Props = $props();
	const id = $props.id();

	const testRows: { key: Exclude<keyof ModelTest, 'canUseTools'>; label: () => string }[] = [
		{ key: 'structured', label: m.test_structured },
		{ key: 'fileReader', label: m.test_file_reader },
		{ key: 'planted', label: m.test_planted },
		{ key: 'language', label: m.test_language }
	];

	let openRouterModels = $state<string[]>([]);
	let listFailed = $state(false);
	let testing = $state(false);
	let test = $state<ModelTest>();
	let problem = $state('');

	const suggestions = $derived.by(() => {
		if (choice?.provider === GEMINI) {
			return geminiModels;
		}
		return choice?.provider === OPENROUTER ? openRouterModels : [];
	});

	$effect(() => {
		if (choice?.provider === OPENROUTER) {
			void loadOpenRouterModels();
		}
	});

	async function loadOpenRouterModels() {
		try {
			const response = await fetch('/api/settings/models');
			listFailed = !response.ok;
			if (response.ok) {
				openRouterModels = (await response.json()) as string[];
			}
		} catch {
			listFailed = true;
		}
	}

	function changeProvider(provider: string) {
		choice = provider ? { provider, model: '' } : null;
		clearTest();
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
				body: JSON.stringify(choice)
			});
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

<fieldset class="rounded-lg border border-line bg-subtle/40 p-4">
	<legend class="px-1.5 text-sm font-semibold text-ink">{title}</legend>
	{#if help}
		<p class="mb-3.5 text-xs leading-relaxed text-muted">{help}</p>
	{/if}
	<div class="flex flex-wrap items-end gap-3">
		<Select
			label={m.model_provider()}
			value={choice ? choice.provider : ''}
			options={[
				{ value: '', label: m.model_none() },
				...providers.map((provider) => ({ value: provider, label: provider }))
			]}
			onchange={changeProvider}
		/>
		{#if choice}
			<div class="min-w-0 flex-1 basis-56">
				<TextField
					label={m.model_name()}
					maxlength={200}
					list="{id}-models"
					bind:value={choice.model}
					oninput={clearTest}
				/>
			</div>
			<datalist id="{id}-models">
				{#each suggestions as model (model)}
					<option value={model}></option>
				{/each}
			</datalist>
			<Button type="button" disabled={testing || !choice.model.trim()} onclick={runTest}>
				{m.model_test()}
			</Button>
		{/if}
	</div>
	{#if choice}
		<p class="mt-2.5 text-xs text-muted">{m.model_test_help({ count: testRequests })}</p>
	{/if}
	{#if listFailed && choice?.provider === OPENROUTER}
		<p class="mt-2 text-xs font-medium text-attention">{m.model_list_failed()}</p>
	{/if}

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
</fieldset>
