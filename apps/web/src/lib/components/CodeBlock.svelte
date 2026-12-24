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

<figure class="mt-3 overflow-hidden rounded-md border border-line bg-surface">
	<figcaption class="border-b border-line bg-subtle px-3 py-1.5 text-xs font-medium text-muted">
		{label}
	</figcaption>
	<pre
		class="overflow-x-auto bg-subtle/40 p-3 font-mono text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap"><code
			>{#each tokens ?? [{ text: code }] as { text, color }, index (index)}{#if color}<span
						class={colors[color]}>{text}</span
					>{:else}{text}{/if}{/each}</code
		></pre>
</figure>
