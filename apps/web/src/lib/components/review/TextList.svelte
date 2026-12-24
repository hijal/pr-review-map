<script lang="ts">
	let { title, items }: { title: string; items: string[] } = $props();
</script>

{#if items.length > 0}
	<h3 class="font-medium">{title}</h3>
	<ul class="mt-2 mb-6 list-disc space-y-1 pl-5 wrap-anywhere">
		{#each items as item, index (index)}
			<li>{item}</li>
		{/each}
	</ul>
{/if}
