<script lang="ts">
	import { HTTP_STATUS, type AiSetup } from '@pr-review-map/core';
	import type { ModelTest } from '@pr-review-map/review';
	import { onMount, untrack } from 'svelte';
	import Button from '#lib/components/Button.svelte';
	import Checkbox from '#lib/components/settings/Checkbox.svelte';
	import NumberField from '#lib/components/settings/NumberField.svelte';
	import TextField from '#lib/components/settings/TextField.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { problemNotices } from '#lib/problem-notices.ts';
	import type { ModelTestAnswer } from '#lib/settings-api.ts';
	import { loadModels, type LoadedModels } from '#lib/ai-setup.ts';
	import ProviderFields from '#lib/components/settings/ProviderFields.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import ModelModal from '#lib/components/settings/ModelModal.svelte';

	type Props = {
		provider: AiSetup;
		testRequests: number;
		onclose: (isSaved: boolean) => void;
	};

	let { provider, testRequests, onclose }: Props = $props();
	const id = $props.id();

	const ai = $state(untrack(() => ({ ...provider })));
	let saving = $state(false);
	let saveProblem = $state('');
	let dialog: HTMLDialogElement;

	const testRows: { key: Exclude<keyof ModelTest, 'canUseTools'>; label: () => string }[] = [
		{ key: 'structured', label: m.test_structured },
		{ key: 'fileReader', label: m.test_file_reader },
		{ key: 'planted', label: m.test_planted },
		{ key: 'language', label: m.test_language }
	];

	let list = $state<LoadedModels>();
	let loading = $state(false);
	let isPicking = $state(false);
	let testing = $state(false);
	let test = $state<ModelTest>();
	let problem = $state('');

	const models = $derived(list && 'models' in list ? list.models : []);

	onMount(() => {
		void load();
	});

	function open(element: HTMLDialogElement) {
		dialog = element;
		dialog.showModal();
	}

	async function save(event: SubmitEvent) {
		event.preventDefault();
		saving = true;
		saveProblem = '';
		try {
			const response = await fetch(`/api/settings/ai/${ai.provider}`, {
				method: 'PUT',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(ai)
			});
			if (response.ok) {
				dialog.close('saved');
			} else {
				saveProblem = m.ai_invalid();
			}
		} catch {
			saveProblem = m.settings_failed();
		} finally {
			saving = false;
		}
	}

	function clearModels() {
		list = undefined;
		clearTest();
	}

	async function load() {
		clearModels();
		loading = true;
		list = await loadModels(ai);
		loading = false;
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

	async function loadAndPick() {
		await load();
		isPicking = models.length > 0;
	}

	function finishPicking(model: string) {
		isPicking = false;
		if (model !== ai.model) {
			ai.model = model;
			clearTest();
		}
	}
</script>

<dialog
	{@attach open}
	aria-labelledby="{id}-title"
	class="animate-reveal m-auto w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-lg border border-line bg-surface text-ink shadow-lg backdrop:bg-black/50"
	onclose={(event) => onclose(event.currentTarget.returnValue === 'saved')}
>
	<form onsubmit={save}>
		<div class="px-5 pt-5 pb-4">
			<h2 id="{id}-title" class="mb-4 text-base font-semibold tracking-tight wrap-anywhere">
				{m.ai_edit_title({ provider: ai.provider })}
			</h2>
			<div class="grid gap-4 sm:grid-cols-2">
				<ProviderFields {ai} canRename={false} onconnectionchange={clearModels} />
				<div class="flex items-end">
					<Button
						type="button"
						disabled={loading || !ai.baseUrl.trim() || !ai.keyName.trim()}
						onclick={loadAndPick}
					>
						{loading ? m.model_loading() : m.model_load()}
					</Button>
				</div>
			</div>
			<div role="status">
				{#if list && 'problem' in list}
					<p class="animate-reveal mt-2 text-sm font-medium wrap-anywhere text-accent">
						{list.problem}
					</p>
				{:else if list}
					<p class="mt-2 text-sm text-muted">{m.model_found({ count: list.models.length })}</p>
				{/if}
			</div>

			<div class="mt-4 flex flex-wrap items-end gap-3">
				<div class="min-w-0 flex-1 basis-56">
					{#if models.length === 0}
						<TextField
							label={m.model_name()}
							maxlength={200}
							bind:value={ai.model}
							oninput={clearTest}
						/>
					{:else}
						<span id="{id}-label" class="mb-1.5 block text-sm font-medium text-ink">
							{m.model_name()}
						</span>
						<button
							type="button"
							aria-labelledby="{id}-label {id}-model"
							aria-haspopup="dialog"
							onclick={() => (isPicking = true)}
							class="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-md border border-line bg-surface px-3 py-2 text-left text-sm text-ink shadow-2xs transition-colors duration-150 hover:border-line-strong motion-reduce:transition-none"
						>
							<span id="{id}-model" class="min-w-0 wrap-anywhere">
								{ai.model || m.setup_model()}
							</span>
							<Icon name="chevron-right" class="size-4 shrink-0 text-muted" />
						</button>
					{/if}
				</div>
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
			</div>
			<div class="mt-4">
				<Checkbox label={m.ai_private()} bind:checked={ai.allowPrivate} />
			</div>
			{#if saveProblem}
				<p role="alert" class="mt-3 text-sm font-medium wrap-anywhere text-accent">{saveProblem}</p>
			{/if}
		</div>
		<div
			class="flex flex-wrap justify-end gap-2 border-t border-line-subtle bg-subtle/50 px-5 py-3"
		>
			<Button type="button" onclick={() => dialog.close()}>{m.cancel_button()}</Button>
			<Button type="submit" variant="primary" disabled={saving || !ai.model.trim()}>
				{m.ai_save()}
			</Button>
		</div>
	</form>
	{#if isPicking}
		<ModelModal {models} model={ai.model} onclose={finishPicking} />
	{/if}
</dialog>
