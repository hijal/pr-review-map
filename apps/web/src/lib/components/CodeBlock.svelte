<script lang="ts">
	let { label, code }: { label: string; code: string } = $props();
</script>

<figure class="mt-3">
	<figcaption class="mb-1 text-sm font-medium">{label}</figcaption>
	<pre class="rounded border border-line p-3 text-sm wrap-anywhere whitespace-pre-wrap"><code
			>{code}</code
		></pre>
</figure>
