<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import ReviewList from '#lib/components/ReviewList.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{m.app_name()}</title>
</svelte:head>

<h1 class="text-2xl font-bold">{m.app_name()}</h1>

<h2 class="mt-8 mb-4 text-lg font-bold">{m.recent_reviews()}</h2>
{#if data.reviews.length > 0}
	<ReviewList reviews={data.reviews} />
{:else}
	<p>{m.no_reviews()}</p>
{/if}
