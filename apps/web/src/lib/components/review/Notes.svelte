<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import Panel from '#lib/components/Panel.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';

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
				<svg viewBox="0 0 16 16" aria-hidden="true" class="size-3.5 shrink-0 fill-current">
					<path
						d="M4 4a4 4 0 0 1 8 0v2h.25c.966 0 1.75.784 1.75 1.75v5.5A1.75 1.75 0 0 1 12.25 15h-8.5A1.75 1.75 0 0 1 2 13.25v-5.5C2 6.784 2.784 6 3.75 6H4Zm8.25 3.5h-8.5a.25.25 0 0 0-.25.25v5.5c0 .138.112.25.25.25h8.5a.25.25 0 0 0 .25-.25v-5.5a.25.25 0 0 0-.25-.25ZM10.5 6V4a2.5 2.5 0 1 0-5 0v2Z"
					/>
				</svg>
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
					<svg viewBox="0 0 16 16" aria-hidden="true" class="size-3.5 shrink-0 fill-current">
						<path
							d="M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z"
						/>
					</svg>
					<span>{m.notes_saved()}</span>
				{/if}
			</p>
			<Button type="submit" variant="primary">{m.notes_save()}</Button>
		</div>
	</form>
</Panel>
