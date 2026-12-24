<script lang="ts">
	import type { Snippet } from 'svelte';

	let { title, children }: { title: string; children: Snippet } = $props();
	const id = $props.id();
</script>

<section aria-labelledby={id} class="mt-10">
	<h2 {id} class="mb-4 text-lg font-bold">{title}</h2>
	{@render children()}
</section>
