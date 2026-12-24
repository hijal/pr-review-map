<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import Panel from '#lib/components/Panel.svelte';
	import { m } from '#lib/paraglide/messages.js';

	const MAX_LENGTH = 20_000;

	let { notes, onsave }: { notes: string; onsave: (notes: string) => Promise<boolean> } = $props();
	const id = $props.id();

	let draft = $derived(notes);
	let saved = $state(false);

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		saved = await onsave(draft);
	}
</script>

<Panel title={m.notes_title()}>
	<form onsubmit={submit}>
		<label for={id} class="mb-1.5 block text-sm font-medium text-ink">{m.notes_label()}</label>
		<textarea
			{id}
			rows="4"
			maxlength={MAX_LENGTH}
			bind:value={draft}
			oninput={() => (saved = false)}
			class="mb-3 w-full rounded-md border border-line bg-surface p-3 text-sm text-ink shadow-2xs hover:border-line-strong"
		></textarea>
		<div class="flex flex-wrap items-center gap-3">
			<Button type="submit" variant="primary">{m.notes_save()}</Button>
			<p role="status" class="text-sm font-medium text-success">{saved ? m.notes_saved() : ''}</p>
		</div>
	</form>
</Panel>
