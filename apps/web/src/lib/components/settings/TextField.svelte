<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';

	type Props = { label: string; value: string } & Omit<HTMLInputAttributes, 'value'>;

	let { label, value = $bindable(), ...rest }: Props = $props();
	const id = $props.id();
</script>

<div>
	<label for={id} class="mb-1.5 block text-sm font-medium text-ink">{label}</label>
	<input
		{id}
		type="text"
		required
		spellcheck="false"
		autocomplete="off"
		bind:value
		class="min-h-11 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink shadow-2xs transition-colors duration-150 hover:border-line-strong motion-reduce:transition-none"
		{...rest}
	/>
</div>
