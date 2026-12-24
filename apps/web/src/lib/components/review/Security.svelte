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
		<p>{m.security_none()}</p>
	{/if}
	{#if security.reaches.length > 0}
		<h3 class="font-medium">{m.security_reaches()}</h3>
		<dl class="mt-2 mb-6 space-y-2 wrap-anywhere">
			{#each security.reaches as reach, index (index)}
				<div>
					<dt class="text-sm font-medium text-muted">{reachLabels[reach.area]()}</dt>
					<dd>{reach.detail}</dd>
				</div>
			{/each}
		</dl>
	{/if}
	<TextList title={m.security_checked()} items={security.checked} />
	<TextList title={m.security_advice()} items={security.advice} />
</Panel>
