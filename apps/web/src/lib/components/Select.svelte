<script lang="ts">
	type Props = {
		label: string;
		value: string;
		options: { value: string; label: string }[];
		onchange: (value: string) => void;
		inline?: boolean;
	};

	let { label, value, options, onchange, inline = false }: Props = $props();
	const id = $props.id();
</script>

<div class={inline ? 'flex items-center gap-2' : undefined}>
	<label for={id} class={['text-xs font-medium text-muted', !inline && 'mb-1.5 block']}>
		{label}
	</label>
	<div class="relative inline-block">
		<select
			{id}
			{value}
			onchange={(event) => onchange(event.currentTarget.value)}
			class="min-w-24 cursor-pointer appearance-none rounded-md border border-line bg-control py-2.5 pr-9 pl-3 text-sm leading-5.5 font-medium text-ink shadow-2xs transition-colors hover:border-line-strong hover:bg-control-hover motion-reduce:transition-none"
		>
			{#each options as option (option.value)}
				<option value={option.value} class="bg-surface text-ink">{option.label}</option>
			{/each}
		</select>
		<svg
			viewBox="0 0 16 16"
			aria-hidden="true"
			class="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 fill-current text-muted"
		>
			<path
				d="M12.78 5.22a.749.749 0 0 1 0 1.06l-4.25 4.25a.749.749 0 0 1-1.06 0L3.22 6.28a.749.749 0 1 1 1.06-1.06L8 8.939l3.72-3.719a.749.749 0 0 1 1.06 0Z"
			/>
		</svg>
	</div>
</div>
