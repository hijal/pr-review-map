<script lang="ts">
	import type { NewestCheck } from '@pr-review-map/core';
	import StartReview from '#lib/components/StartReview.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';

	type Props = { reviewId: string; reviewedAt: string; pullRequest: string };

	let { reviewId, reviewedAt, pullRequest }: Props = $props();

	let isOutdated = $state(false);
	let checkFailed = $state(false);

	const dateFormat = new Intl.DateTimeFormat(getLocale(), {
		dateStyle: 'medium',
		timeStyle: 'short'
	});

	$effect(() => {
		const controller = new AbortController();
		void check(reviewId, controller.signal);
		return () => controller.abort();
	});

	async function check(id: string, signal: AbortSignal) {
		isOutdated = false;
		checkFailed = false;
		try {
			const response = await fetch(`/api/reviews/${id}/newest`, { signal });
			if (response.ok) {
				({ isOutdated } = (await response.json()) as NewestCheck);
			} else {
				checkFailed = true;
			}
		} catch {
			checkFailed = !signal.aborted;
		}
	}
</script>

<p class="mt-2 text-xs text-muted">
	{m.version_reviewed({ time: dateFormat.format(new Date(reviewedAt)) })}
	{checkFailed ? m.version_check_failed() : ''}
</p>
<div role="status">
	{#if isOutdated}
		<div class="mt-4 rounded-md border border-attention-line bg-attention-bg px-4 py-3 text-sm">
			<p class="font-semibold text-attention">{m.version_outdated()}</p>
			<p class="mt-0.5 text-ink">{m.version_outdated_next()}</p>
		</div>
	{/if}
</div>
{#key pullRequest}
	<StartReview
		{pullRequest}
		label={isOutdated ? m.version_review_newest() : m.version_review_again()}
		isRepeat={!isOutdated}
	/>
{/key}
