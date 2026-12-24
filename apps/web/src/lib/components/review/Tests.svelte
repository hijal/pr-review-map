<script lang="ts">
	import type { ReviewResult } from '@pr-review-map/core';
	import Panel from '#lib/components/Panel.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { testResultLabels } from '#lib/review-labels.ts';

	let { tests }: Pick<ReviewResult, 'tests'> = $props();

	const resultStyles: Record<ReviewResult['tests'][number]['result'], string> = {
		'not-run': 'border-line bg-surface text-muted',
		passed: 'border-success-line bg-success-bg text-success',
		failed: 'border-accent-line bg-accent-bg text-accent'
	};
</script>

<Panel title={m.tests_title()}>
	<div class="space-y-4">
		{#each tests as test, index (index)}
			<div class="rounded-md border border-line bg-subtle/40 p-4 wrap-anywhere">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<h3 class="font-mono text-sm font-semibold text-ink">{test.suite}</h3>
					<span
						class={[
							'inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium',
							resultStyles[test.result]
						]}
					>
						{testResultLabels[test.result]()}
					</span>
				</div>
				{#if test.detail}
					<p class="mt-1.5 text-sm text-ink">{test.detail}</p>
				{/if}
				<dl class="mt-3 grid gap-3 border-t border-line-subtle pt-3 sm:grid-cols-2">
					<div>
						<dt class="text-xs font-semibold text-muted uppercase">{m.tests_covers()}</dt>
						<dd class="mt-1 text-sm text-ink">{test.covers}</dd>
					</div>
					<div>
						<dt class="text-xs font-semibold text-muted uppercase">{m.tests_missing()}</dt>
						<dd class="mt-1 text-sm text-ink">{test.missing}</dd>
					</div>
				</dl>
			</div>
		{:else}
			<p class="text-sm text-muted">{m.tests_none()}</p>
		{/each}
	</div>
</Panel>
