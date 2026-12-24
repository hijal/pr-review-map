<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';

	type Props = { label: string; value: string } & Omit<HTMLInputAttributes, 'value'>;

	let { label, value = $bindable(), ...rest }: Props = $props();
	const id = $props.id();
</script>

<div>
	<label for={id} class="mb-1 block text-sm font-medium">{label}</label>
	<input
		{id}
		type="text"
		required
		spellcheck="false"
		autocomplete="off"
		bind:value
		class="min-h-11 w-full rounded border border-ink px-3"
		{...rest}
	/>
</div>
