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
	<label for={id} class="mb-1.5 block text-sm font-medium text-ink">{label}</label>
	<select
		{id}
		{value}
		onchange={(event) => onchange(event.currentTarget.value)}
		class="min-h-11 rounded-md border border-line bg-control px-3 text-sm font-medium text-ink shadow-2xs transition-colors hover:border-line-strong hover:bg-control-hover motion-reduce:transition-none"
	>
		{#each options as option (option.value)}
			<option value={option.value}>{option.label}</option>
		{/each}
	</select>
</div>
