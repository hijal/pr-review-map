<script lang="ts">
	import type { Snippet } from 'svelte';

	type Props = {
		title: string;
		description?: string;
		sectionId?: string;
		spaced?: boolean;
		children: Snippet;
	};

	let { title, description, sectionId, spaced = true, children }: Props = $props();
	const id = $props.id();
</script>

<section
	id={sectionId}
	aria-labelledby={id}
	class={[
		'scroll-mt-6 overflow-hidden rounded-lg border border-line bg-surface shadow-2xs',
		spaced && 'mt-6'
	]}
>
	<div class="border-b border-line bg-subtle px-4 py-3 sm:px-5">
		<h2 {id} class="text-base font-semibold tracking-tight text-ink">{title}</h2>
		{#if description}
			<p class="mt-0.5 text-xs text-muted">{description}</p>
		{/if}
	</div>
	<div class="p-4 sm:p-5">
		{@render children()}
	</div>
</section>
