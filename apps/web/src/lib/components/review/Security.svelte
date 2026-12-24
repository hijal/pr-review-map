<script lang="ts">
	import type { ReviewResult } from '@pr-review-map/core';
	import Panel from '#lib/components/Panel.svelte';
	import TextList from '#lib/components/review/TextList.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { reachLabels } from '#lib/review-labels.ts';

	let { security }: Pick<ReviewResult, 'security'> = $props();

	const empty = $derived(
		security.reaches.length + security.checked.length + security.advice.length === 0
	);
</script>

<Panel title={m.security_title()}>
	{#if empty}
		<p class="text-sm text-muted">{m.security_none()}</p>
	{/if}
	{#if security.reaches.length > 0}
		<h3 class="text-sm font-semibold text-ink">{m.security_reaches()}</h3>
		<dl class="mt-2 mb-5 grid gap-2.5 wrap-anywhere sm:grid-cols-2">
			{#each security.reaches as reach, index (index)}
				<div class="rounded-md border border-line-subtle bg-subtle/50 p-3">
					<dt
						class="inline-flex rounded-full border border-line bg-surface px-2.5 py-0.5 text-xs font-medium text-muted"
					>
						{reachLabels[reach.area]()}
					</dt>
					<dd class="mt-1.5 text-sm text-ink">{reach.detail}</dd>
				</div>
			{/each}
		</dl>
	{/if}
	<TextList title={m.security_checked()} items={security.checked} />
	<TextList title={m.security_advice()} items={security.advice} />
</Panel>
