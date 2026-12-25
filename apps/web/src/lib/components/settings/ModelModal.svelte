<script lang="ts">
	import type { ListedModel } from '@pr-review-map/review';
	import { untrack } from 'svelte';
	import Button from '#lib/components/Button.svelte';
	import ModelPicker from '#lib/components/settings/ModelPicker.svelte';
	import { m } from '#lib/paraglide/messages.js';

	type Props = { models: ListedModel[]; model: string; onclose: (model: string) => void };

	let { models, model, onclose }: Props = $props();
	const id = $props.id();

	let picked = $state(untrack(() => model));
	let dialog: HTMLDialogElement;

	function open(element: HTMLDialogElement) {
		dialog = element;
		dialog.showModal();
	}

	// The settings form is around this one, and would save everything
	function submit(event: SubmitEvent) {
		event.preventDefault();
		event.stopPropagation();
		dialog.close('picked');
	}
</script>

<dialog
	{@attach open}
	aria-labelledby="{id}-title"
	class="animate-reveal m-auto w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-lg border border-line bg-surface text-ink shadow-lg backdrop:bg-black/50"
	onclose={(event) => onclose(event.currentTarget.returnValue === 'picked' ? picked : model)}
>
	<form onsubmit={submit}>
		<div class="px-5 pt-5 pb-4">
			<h2 id="{id}-title" class="mb-4 text-base font-semibold tracking-tight">{m.setup_model()}</h2>
			<ModelPicker {models} bind:model={picked} />
		</div>
		<div
			class="flex flex-wrap justify-end gap-2 border-t border-line-subtle bg-subtle/50 px-5 py-3"
		>
			<Button type="button" onclick={() => dialog.close()}>{m.cancel_button()}</Button>
			<Button type="submit" variant="primary" disabled={!picked}>{m.models_use()}</Button>
		</div>
	</form>
</dialog>
