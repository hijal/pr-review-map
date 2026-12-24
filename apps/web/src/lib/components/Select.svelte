<script lang="ts">
	type Props = {
		label: string;
		value: string;
		options: { value: string; label: string }[];
		onchange: (value: string) => void;
	};

	let { label, value, options, onchange }: Props = $props();
	const id = $props.id();
</script>

<div>
	<label for={id} class="mb-1 block text-sm font-medium">{label}</label>
	<select
		{id}
		{value}
		onchange={(event) => onchange(event.currentTarget.value)}
		class="min-h-11 rounded border border-ink bg-surface px-3"
	>
		{#each options as option (option.value)}
			<option value={option.value}>{option.label}</option>
		{/each}
	</select>
</div>
