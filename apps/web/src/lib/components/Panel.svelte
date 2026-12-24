<script lang="ts">
	import type { Snippet } from 'svelte';

	let { title, children }: { title: string; children: Snippet } = $props();
	const id = $props.id();
</script>

<section
	aria-labelledby={id}
	class="mt-6 overflow-hidden rounded-lg border border-line bg-surface shadow-2xs"
>
	<div class="border-b border-line bg-subtle px-4 py-3 sm:px-5">
		<h2 {id} class="text-base font-semibold tracking-tight text-ink">{title}</h2>
	</div>
	<div class="p-4 sm:p-5">
		{@render children()}
	</div>
</section>
