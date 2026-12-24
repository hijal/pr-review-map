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
		medium: 'fill-attention',
		low: 'fill-line-strong'
	};
	const decisionStyles: Record<ReviewResult['verdict']['decision'], string> = {
		approve: 'border-success-line bg-success-bg text-success',
		comment: 'border-attention-line bg-attention-bg text-attention',
		'request-changes': 'border-accent-line bg-accent-bg text-accent'
	};
	const numberFormat = new Intl.NumberFormat(getLocale());

	const starts = $derived({
		high: 0,
		medium: totals.linesByRisk.high,
		low: totals.linesByRisk.high + totals.linesByRisk.medium
	});
</script>

<section class="mt-6 rounded-lg border border-line bg-surface p-5 shadow-2xs">
	<div class="flex flex-wrap items-center gap-2.5">
		<span
			class={[
				'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold',
				decisionStyles[verdict.decision]
			]}
		>
			{#if verdict.decision === 'approve'}
				<svg viewBox="0 0 16 16" aria-hidden="true" class="size-3.5 fill-current">
					<path
						d="M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z"
					/>
				</svg>
			{:else if verdict.decision === 'request-changes'}
				<svg viewBox="0 0 16 16" aria-hidden="true" class="size-3.5 fill-current">
					<path
						d="M6.457 1.047c.659-1.234 2.427-1.234 3.086 0l6.082 11.378A1.75 1.75 0 0 1 14.082 15H1.918a1.75 1.75 0 0 1-1.543-2.575ZM8 5a.75.75 0 0 0-.75.75v2.5a.75.75 0 0 0 1.5 0v-2.5A.75.75 0 0 0 8 5Zm1 6a1 1 0 1 0-2 0 1 1 0 0 0 2 0Z"
					/>
				</svg>
			{:else}
				<svg viewBox="0 0 16 16" aria-hidden="true" class="size-3.5 fill-current">
					<path
						d="M1 2.75C1 1.784 1.784 1 2.75 1h10.5c.966 0 1.75.784 1.75 1.75v7.5A1.75 1.75 0 0 1 13.25 12H9.06l-2.573 2.573A1.458 1.458 0 0 1 4 13.543V12H2.75A1.75 1.75 0 0 1 1 10.25Zm1.75-.25a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h2a.75.75 0 0 1 .75.75v2.19l2.72-2.72a.749.749 0 0 1 .53-.22h4.5a.25.25 0 0 0 .25-.25v-7.5a.25.25 0 0 0-.25-.25Z"
					/>
				</svg>
			{/if}
			{decisionLabels[verdict.decision]()}
		</span>
		<p class="text-lg font-semibold tracking-tight wrap-anywhere text-ink">{verdict.title}</p>
	</div>

	<p class="mt-3 text-sm leading-relaxed text-ink">{verdict.reason}</p>
	<p class="mt-2 text-xs text-muted">{m.decision_hint()}</p>

	{#if totals.added > 0}
		<div class="mt-5 overflow-hidden rounded-full bg-subtle">
			<svg
				viewBox="0 0 {totals.added} 1"
				preserveAspectRatio="none"
				aria-hidden="true"
				class="block h-2.5 w-full"
			>
				{#each RISKS as risk (risk)}
					<rect x={starts[risk]} width={totals.linesByRisk[risk]} height="1" class={fills[risk]} />
				{/each}
			</svg>
		</div>
	{/if}

	<div
		class="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-line-subtle pt-3"
	>
		<ul class="flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
			{#each RISKS as risk (risk)}
				<li class="flex items-center gap-2 text-ink">
					<svg viewBox="0 0 8 8" aria-hidden="true" class="size-2.5 shrink-0">
						<circle cx="4" cy="4" r="4" class={fills[risk]} />
					</svg>
					<span class="font-medium">{lineLabels[risk]()}:</span>
					<span class="text-muted">
						{m.lines_count({ count: numberFormat.format(totals.linesByRisk[risk]) })}
					</span>
				</li>
			{/each}
		</ul>
		<p class="font-mono text-xs text-muted">
			{m.totals({
				files: numberFormat.format(totals.files),
				added: numberFormat.format(totals.added),
				deleted: numberFormat.format(totals.deleted)
			})}
		</p>
	</div>
</section>
