<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';

	type Props = { label: string; help?: string; value: number | null } & Omit<
		HTMLInputAttributes,
		'value'
	>;

	let { label, help, value = $bindable(), ...rest }: Props = $props();
	const id = $props.id();
</script>

<div>
	<label for={id} class="mb-1.5 block text-sm font-medium text-ink">{label}</label>
	<input
		{id}
		type="number"
		min="1"
		aria-describedby={help ? `${id}-help` : undefined}
		bind:value
		class="min-h-11 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink shadow-2xs hover:border-line-strong"
		{...rest}
	/>
	{#if help}
		<p id="{id}-help" class="mt-1 text-xs text-muted">{help}</p>
	{/if}
</div>
