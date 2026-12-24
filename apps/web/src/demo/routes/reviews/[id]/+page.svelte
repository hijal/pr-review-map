<script lang="ts">
	import type { ReviewResult } from '@pr-review-map/core';
	import { onMount } from 'svelte';
	import ReviewContent from '#lib/components/review/ReviewContent.svelte';
	import Verdict from '#lib/components/review/Verdict.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { ReviewCode } from '#lib/code-tokens.ts';

	type Props = { data: { review: ReviewResult; code: ReviewCode }; params: { id: string } };

	let { data, params }: Props = $props();

	const review = $derived(data.review);
	let ready = $state(false);

	onMount(() => {
		ready = true;
	});
</script>

<svelte:head>
	<title>{review.pr.title} · {m.app_name()}</title>
</svelte:head>

<p class="mb-6 rounded-md border border-link-line bg-link-bg px-4 py-3 text-sm text-ink">
	{m.demo_notice()}
</p>
<div class="border-b border-line pb-5">
	<p class="flex flex-wrap items-center gap-1.5 font-mono text-sm wrap-anywhere text-muted">
		<span>{review.pr.repo}</span>
		{#if review.pr.number !== null}
			<span
				class="rounded-full border border-line bg-subtle px-2 py-0.5 text-xs font-medium text-ink"
			>
				#{review.pr.number}
			</span>
		{/if}
	</p>
	<h1 class="mt-2 text-2xl font-semibold tracking-tight wrap-anywhere text-ink">
		{review.pr.title}
	</h1>
</div>

<!-- Filters live in the address, which can't be read while the page is built -->
{#if ready}
	<ReviewContent reviewId={params.id} {review} code={data.code} />
{:else}
	<Verdict verdict={review.verdict} totals={review.totals} />
{/if}
