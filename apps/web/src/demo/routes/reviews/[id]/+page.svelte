<script lang="ts">
	import type { ReviewResult } from '@pr-review-map/core';
	import { onMount } from 'svelte';
	import ReviewContent from '#lib/components/review/ReviewContent.svelte';
	import Verdict from '#lib/components/review/Verdict.svelte';
	import { m } from '#lib/paraglide/messages.js';

	type Props = { data: { review: ReviewResult }; params: { id: string } };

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

<p class="mb-6 border border-ink p-3">{m.demo_notice()}</p>
<p class="text-sm wrap-anywhere text-muted">
	{review.pr.repo}{review.pr.number === null ? '' : ` #${review.pr.number}`}
</p>
<h1 class="text-2xl font-bold wrap-anywhere">{review.pr.title}</h1>

<!-- Filters live in the address, which can't be read while the page is built -->
{#if ready}
	<ReviewContent reviewId={params.id} {review} />
{:else}
	<Verdict verdict={review.verdict} totals={review.totals} />
{/if}
