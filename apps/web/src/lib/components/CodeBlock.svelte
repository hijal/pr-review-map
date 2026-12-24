<script lang="ts">
	import type { CodeColor, CodeToken } from '#lib/code-tokens.ts';

	let { label, code, tokens }: { label: string; code: string; tokens?: CodeToken[] } = $props();

	const colors: Record<CodeColor, string> = {
		comment: 'text-code-comment',
		keyword: 'text-code-keyword',
		string: 'text-code-string',
		constant: 'text-code-constant'
	};
</script>

<figure class="mt-3">
	<figcaption class="mb-1 text-sm font-medium">{label}</figcaption>
	<pre class="rounded border border-line p-3 text-sm wrap-anywhere whitespace-pre-wrap"><code
			>{#each tokens ?? [{ text: code }] as { text, color }, index (index)}{#if color}<span
						class={colors[color]}>{text}</span
					>{:else}{text}{/if}{/each}</code
		></pre>
</figure>
