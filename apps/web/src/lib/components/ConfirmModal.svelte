<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import { m } from '#lib/paraglide/messages.js';

	type Props = {
		title: string;
		text: string;
		confirmLabel: string;
		onclose: (isConfirmed: boolean) => void;
	};

	let { title, text, confirmLabel, onclose }: Props = $props();
	const id = $props.id();

	function open(dialog: HTMLDialogElement) {
		dialog.showModal();
	}
</script>

<dialog
	{@attach open}
	aria-labelledby="{id}-title"
	aria-describedby="{id}-text"
	class="animate-reveal m-auto w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-lg border border-line bg-surface text-ink shadow-lg backdrop:bg-black/50"
	onclose={(event) => onclose(event.currentTarget.returnValue === 'confirm')}
>
	<div class="px-5 pt-5 pb-4">
		<h2 id="{id}-title" class="text-base font-semibold tracking-tight">{title}</h2>
		<p id="{id}-text" class="mt-2 text-sm wrap-anywhere text-muted">{text}</p>
	</div>
	<!-- Cancel comes first, so it has the focus when the modal opens -->
	<form
		method="dialog"
		class="flex flex-wrap justify-end gap-2 border-t border-line-subtle bg-subtle/50 px-5 py-3"
	>
		<Button type="submit" value="cancel">{m.cancel_button()}</Button>
		<Button type="submit" value="confirm" variant="danger">{confirmLabel}</Button>
	</form>
</dialog>
