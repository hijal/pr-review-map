<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import Panel from '#lib/components/Panel.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import Icon from '#lib/components/Icon.svelte';

	const MAX_LENGTH = 20_000;

	let { notes, onsave }: { notes: string; onsave: (notes: string) => Promise<boolean> } = $props();
	const id = $props.id();

	const numberFormat = new Intl.NumberFormat(getLocale());

	let draft = $derived(notes);
	let saved = $state(false);

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		saved = await onsave(draft);
	}
</script>

<Panel title={m.notes_title()}>
	<form onsubmit={submit} class="overflow-hidden rounded-md border border-line bg-surface">
		<div
			class="flex flex-wrap items-center justify-between gap-2 border-b border-line-subtle bg-subtle/60 px-3.5 py-2"
		>
			<label for={id} class="flex items-center gap-1.5 text-xs font-medium text-muted">
				<Icon name="lock" class="size-3.5 shrink-0" />
				<span>{m.notes_label()}</span>
			</label>
			<span class="font-mono text-xs text-muted">
				{numberFormat.format(draft.length)} / {numberFormat.format(MAX_LENGTH)}
			</span>
		</div>

		<div class="p-3">
			<textarea
				{id}
				rows="5"
				maxlength={MAX_LENGTH}
				bind:value={draft}
				oninput={() => (saved = false)}
				class="block w-full resize-y rounded-md border border-line bg-surface p-3 text-sm leading-relaxed text-ink shadow-2xs hover:border-line-strong"
			></textarea>
		</div>

		<div
			class="flex flex-wrap items-center justify-between gap-3 border-t border-line-subtle bg-subtle/40 px-3.5 py-2.5"
		>
			<p role="status" class="flex items-center gap-1.5 text-xs font-medium text-success">
				{#if saved}
					<Icon name="check" class="size-3.5 shrink-0" />
					<span>{m.notes_saved()}</span>
				{/if}
			</p>
			<Button type="submit" variant="primary">{m.notes_save()}</Button>
		</div>
	</form>
</Panel>
