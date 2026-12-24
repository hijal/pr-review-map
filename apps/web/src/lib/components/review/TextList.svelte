<script lang="ts">
	let { title, items }: { title: string; items: string[] } = $props();
</script>

{#if items.length > 0}
	<div class="mb-5 last:mb-0">
		<h3 class="text-sm font-semibold text-ink">{title}</h3>
		<ul class="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed wrap-anywhere text-ink">
			{#each items as item, index (index)}
				<li>{item}</li>
			{/each}
		</ul>
	</div>
{/if}
