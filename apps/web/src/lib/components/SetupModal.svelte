<script lang="ts">
	import type { ListedModel } from '@pr-review-map/review';
	import { loadModels, NEW_AI_SETUP } from '#lib/ai-setup.ts';
	import Button from '#lib/components/Button.svelte';
	import Checkbox from '#lib/components/settings/Checkbox.svelte';
	import ModelPicker from '#lib/components/settings/ModelPicker.svelte';
	import ProviderFields from '#lib/components/settings/ProviderFields.svelte';
	import TextField from '#lib/components/settings/TextField.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { HTTP_STATUS } from '@pr-review-map/core';

	type Props = { saveLabel: string; onclose: (isSaved: boolean) => void };

	let { saveLabel, onclose }: Props = $props();
	const id = $props.id();

	const ai = $state({ ...NEW_AI_SETUP });
	let step = $state<'provider' | 'model'>('provider');
	let models = $state<ListedModel[]>([]);
	let busy = $state(false);
	let problem = $state('');
	let dialog: HTMLDialogElement;

	function open(element: HTMLDialogElement) {
		dialog = element;
		dialog.showModal();
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		problem = '';
		busy = true;
		await (step === 'provider' ? findModels() : save());
		busy = false;
	}

	async function findModels() {
		const loaded = await loadModels(ai);
		ai.model = '';
		models = 'models' in loaded ? loaded.models : [];
		problem = 'problem' in loaded ? loaded.problem : '';
		if ('models' in loaded || loaded.canTypeName) {
			step = 'model';
		}
	}

	async function save() {
		try {
			const response = await fetch('/api/settings/ai', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(ai)
			});
			if (response.ok) {
				dialog.close('saved');
			} else {
				problem = response.status === HTTP_STATUS.CONFLICT ? m.ai_name_taken() : m.ai_invalid();
			}
		} catch {
			problem = m.settings_failed();
		}
	}

	function goBack() {
		step = 'provider';
		problem = '';
	}
</script>

<dialog
	{@attach open}
	aria-labelledby="{id}-title"
	class="animate-reveal m-auto w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-lg border border-line bg-surface text-ink shadow-lg backdrop:bg-black/50"
	onclose={(event) => onclose(event.currentTarget.returnValue === 'saved')}
>
	<form onsubmit={submit}>
		<div class="px-5 pt-5 pb-4">
			<h2 id="{id}-title" class="text-base font-semibold tracking-tight">
				{step === 'provider' ? m.setup_provider() : m.setup_model()}
			</h2>
			{#if step === 'provider'}
				<p class="mt-2 text-sm text-muted">{m.ai_help()}</p>
				<div class="mt-4 space-y-4">
					<ProviderFields {ai} />
				</div>
				<p class="mt-2.5 text-xs text-muted">{m.ai_hint()}</p>
			{:else}
				<div class="mt-4">
					{#if models.length === 0}
						<TextField label={m.model_name()} maxlength={200} bind:value={ai.model} />
					{:else}
						<ModelPicker {models} bind:model={ai.model} />
					{/if}
				</div>
				<div class="mt-4">
					<Checkbox label={m.ai_private()} bind:checked={ai.allowPrivate} />
				</div>
			{/if}
			{#if problem}
				<p role="alert" class="mt-3 text-sm font-medium wrap-anywhere text-accent">{problem}</p>
			{/if}
		</div>
		<div
			class="flex flex-wrap justify-end gap-2 border-t border-line-subtle bg-subtle/50 px-5 py-3"
		>
			<Button type="button" onclick={() => dialog.close()}>{m.cancel_button()}</Button>
			{#if step === 'model'}
				<Button type="button" disabled={busy} onclick={goBack}>{m.setup_back()}</Button>
			{/if}
			<Button
				type="submit"
				variant="primary"
				disabled={busy || (step === 'model' && !ai.model.trim())}
			>
				{#if step === 'provider'}
					{busy ? m.model_loading() : m.setup_next()}
				{:else}
					{saveLabel}
				{/if}
			</Button>
		</div>
	</form>
</dialog>
