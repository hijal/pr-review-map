<script lang="ts">
	import { RISKS, type ReviewResult, type Risk } from '@pr-review-map/core';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { decisionLabels } from '#lib/review-labels.ts';

	let { verdict, totals }: Pick<ReviewResult, 'verdict' | 'totals'> = $props();

	const lineLabels: Record<Risk, () => string> = {
		high: m.lines_high,
		medium: m.lines_medium,
		low: m.lines_low
	};
	const fills: Record<Risk, string> = {
		high: 'fill-accent',
		medium: 'fill-muted',
		low: 'fill-line'
	};
	const numberFormat = new Intl.NumberFormat(getLocale());

	const starts = $derived({
		high: 0,
		medium: totals.linesByRisk.high,
		low: totals.linesByRisk.high + totals.linesByRisk.medium
	});
</script>

<p class="mt-6 text-xl font-bold">{decisionLabels[verdict.decision]()}: {verdict.title}</p>
<p class="mt-2">{verdict.reason}</p>
<p class="mt-2 text-sm text-muted">{m.decision_hint()}</p>

{#if totals.added > 0}
	<svg
		viewBox="0 0 {totals.added} 1"
		preserveAspectRatio="none"
		aria-hidden="true"
		class="mt-6 h-4 w-full"
	>
		{#each RISKS as risk (risk)}
			<rect x={starts[risk]} width={totals.linesByRisk[risk]} height="1" class={fills[risk]} />
		{/each}
	</svg>
{/if}
<ul class="mt-3 flex flex-wrap gap-x-6 gap-y-2">
	{#each RISKS as risk (risk)}
		<li class="flex items-center gap-2">
			<svg viewBox="0 0 1 1" aria-hidden="true" class="size-3">
				<rect width="1" height="1" class={fills[risk]} />
			</svg>
			{lineLabels[risk]()}: {m.lines_count({
				count: numberFormat.format(totals.linesByRisk[risk])
			})}
		</li>
	{/each}
</ul>
<p class="mt-2 text-sm text-muted">
	{m.totals({
		files: numberFormat.format(totals.files),
		added: numberFormat.format(totals.added),
		deleted: numberFormat.format(totals.deleted)
	})}
</p>
