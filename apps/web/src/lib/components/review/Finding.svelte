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

	const severityBadge: Record<ReviewResult['findings'][number]['severity'], string> = {
		high: 'border-accent-line bg-accent-bg text-accent',
		medium: 'border-attention-line bg-attention-bg text-attention',
		low: 'border-line bg-surface text-muted'
	};
</script>

<article class="overflow-hidden rounded-lg border border-line bg-surface shadow-2xs">
	<div
		class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line bg-subtle px-4 py-2"
	>
		<div class="flex flex-wrap items-center gap-2 text-xs font-medium">
			<span
				class={[
					'inline-flex items-center rounded-full border px-2.5 py-0.5 font-semibold',
					severityBadge[finding.severity]
				]}
			>
				{severityLabels[finding.severity]()}
			</span>
			<span
				class="inline-flex items-center rounded-full border border-line bg-surface px-2.5 py-0.5 text-muted"
			>
				{typeLabels[finding.type]()}
			</span>
		</div>
		<button
			class="min-h-11 cursor-pointer text-left font-mono text-xs font-medium wrap-anywhere text-link hover:underline"
			aria-label={m.finding_location({ path: formatLocation(finding) })}
			onclick={() => onselectfile(finding.path)}
		>
			{formatLocation(finding)}
		</button>
	</div>

	<div class="p-4">
		<h3 class="text-base font-semibold wrap-anywhere text-ink">{finding.title}</h3>
		<p class="mt-2 text-sm leading-relaxed wrap-anywhere text-ink">{finding.detail}</p>
		<CodeBlock label={m.evidence()} code={finding.evidence} tokens={code?.evidence} />
		<p class="mt-2 text-xs text-muted">
			{finding.method === 'ran' ? m.method_ran() : m.method_read()}
		</p>
		{#if finding.fix}
			<div class="mt-4 rounded-md border border-line-subtle bg-subtle/40 p-3.5">
				<h4 class="text-sm font-semibold text-ink">{m.fix_title()}</h4>
				<p class="mt-1 text-sm wrap-anywhere text-ink">{finding.fix.note}</p>
				<CodeBlock label={m.fix_before()} code={finding.fix.before} tokens={code?.before} />
				<CodeBlock label={m.fix_after()} code={finding.fix.after} tokens={code?.after} />
			</div>
		{/if}
		{#if ondismiss}
			<div class="mt-4 border-t border-line-subtle pt-3">
				<Button aria-label={m.dismiss_name({ title: finding.title })} onclick={ondismiss}>
					{m.dismiss()}
				</Button>
			</div>
		{/if}
	</div>
</article>
