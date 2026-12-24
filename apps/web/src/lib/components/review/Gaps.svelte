<script lang="ts">
	import type { ReviewResult } from '@pr-review-map/core';
	import Panel from '#lib/components/Panel.svelte';
	import TextList from '#lib/components/review/TextList.svelte';
	import { m } from '#lib/paraglide/messages.js';

	let { gaps }: Pick<ReviewResult, 'gaps'> = $props();
</script>

<Panel title={m.gaps_title()}>
	{#if gaps.inPr.length + gaps.inReview.length === 0}
		<p class="text-sm text-muted">{m.gaps_none()}</p>
	{/if}
	<TextList title={m.gaps_in_pr()} items={gaps.inPr} />
	<TextList title={m.gaps_in_review()} items={gaps.inReview} />
</Panel>
