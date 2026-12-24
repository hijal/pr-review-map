<script lang="ts">
	type Props = { label: string; help?: string; checked: boolean };

	let { label, help, checked = $bindable() }: Props = $props();
	const id = $props.id();
</script>

<div>
	<label class="flex min-h-11 items-center gap-3 font-medium">
		<input
			type="checkbox"
			aria-describedby={help ? id : undefined}
			bind:checked
			class="size-5 shrink-0 accent-ink"
		/>
		{label}
	</label>
	{#if help}
		<p {id} class="text-sm">{help}</p>
	{/if}
</div>
