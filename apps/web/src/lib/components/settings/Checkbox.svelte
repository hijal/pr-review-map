<script lang="ts">
	type Props = { label: string; help?: string; checked: boolean };

	let { label, help, checked = $bindable() }: Props = $props();
	const id = $props.id();
</script>

<div>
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
		<p {id} class="text-xs text-muted">{help}</p>
	{/if}
</div>
