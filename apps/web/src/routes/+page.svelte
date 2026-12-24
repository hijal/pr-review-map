<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import ReviewList from '#lib/components/ReviewList.svelte';
	import Button from '#lib/components/Button.svelte';
	import StartReview from '#lib/components/StartReview.svelte';
	import type { PageProps } from './$types';
	import { resolve } from '$app/paths';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{m.app_name()}</title>
</svelte:head>

<div class="rounded-lg border border-line bg-surface p-5 shadow-2xs sm:p-6">
	<h1 class="text-2xl font-semibold tracking-tight text-ink">{m.app_name()}</h1>

	{#if !data.aiReady}
		<p
			class="mt-4 rounded-md border border-attention-line bg-attention-bg px-4 py-3 text-sm text-ink"
		>
			{m.start_no_ai()}
			<a href={resolve('/settings')} class="font-semibold text-link underline">
				{m.start_open_settings()}
			</a>
		</p>
	{/if}

	<StartReview />

	<form method="POST" action="?/example" class="mt-4 border-t border-line-subtle pt-4">
		<Button type="submit">{m.open_example()}</Button>
	</form>
</div>

<section class="mt-8">
	<h2 class="mb-3 text-base font-semibold tracking-tight text-ink">{m.recent_reviews()}</h2>
	{#if data.reviews.length > 0}
		<ReviewList reviews={data.reviews} />
	{:else}
		<p class="rounded-lg border border-line bg-subtle/40 px-4 py-8 text-center text-sm text-muted">
			{m.no_reviews()}
		</p>
	{/if}
</section>
