<script lang="ts">
	type Props = { label: string; help?: string; checked: boolean };

	let { label, help, checked = $bindable() }: Props = $props();
	const id = $props.id();
</script>

<div
	class="rounded-md border border-line-subtle bg-subtle/40 px-3.5 py-2 transition-colors duration-150 hover:border-line hover:bg-subtle/70 motion-reduce:transition-none"
>
	<label class="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
		<input
			type="checkbox"
			aria-describedby={help ? id : undefined}
			bind:checked
			class="size-4 shrink-0 accent-link"
		/>
		{label}
	</label>
	{#if help}
		<p {id} class="pb-1 pl-6.5 text-xs leading-relaxed text-muted">{help}</p>
	{/if}
</div>
