<script lang="ts">
	import type { ReviewResult } from '@pr-review-map/core';
	import Button from '#lib/components/Button.svelte';
	import CodeBlock from '#lib/components/CodeBlock.svelte';
	import type { FindingCode } from '#lib/code-tokens.ts';
	import { formatLocation } from '#lib/findings-comment.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { severityLabels, typeLabels } from '#lib/review-labels.ts';

	type Props = {
		finding: ReviewResult['findings'][number];
		code?: FindingCode;
		onselectfile: (path: string) => void;
		ondismiss?: () => void;
	};

	let { finding, code, onselectfile, ondismiss }: Props = $props();
</script>

<article class="py-6">
	<p class="text-sm font-medium">
		<span class={finding.severity === 'high' ? 'text-accent' : undefined}>
			{severityLabels[finding.severity]()}
		</span>
		· {typeLabels[finding.type]()}
	</p>
	<h3 class="mt-1 font-bold wrap-anywhere">{finding.title}</h3>
	<button
		class="min-h-11 cursor-pointer text-left font-mono text-sm wrap-anywhere underline"
		aria-label={m.finding_location({ path: formatLocation(finding) })}
		onclick={() => onselectfile(finding.path)}
	>
		{formatLocation(finding)}
	</button>
	<p class="wrap-anywhere">{finding.detail}</p>
	<CodeBlock label={m.evidence()} code={finding.evidence} tokens={code?.evidence} />
	<p class="mt-1 text-sm text-muted">
		{finding.method === 'ran' ? m.method_ran() : m.method_read()}
	</p>
	{#if finding.fix}
		<h4 class="mt-4 font-medium">{m.fix_title()}</h4>
		<p class="wrap-anywhere">{finding.fix.note}</p>
		<CodeBlock label={m.fix_before()} code={finding.fix.before} tokens={code?.before} />
		<CodeBlock label={m.fix_after()} code={finding.fix.after} tokens={code?.after} />
	{/if}
	{#if ondismiss}
		<div class="mt-4">
			<Button aria-label={m.dismiss_name({ title: finding.title })} onclick={ondismiss}>
				{m.dismiss()}
			</Button>
		</div>
	{/if}
</article>
