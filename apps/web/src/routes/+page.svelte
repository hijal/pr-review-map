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

<h1 class="text-2xl font-bold">{m.app_name()}</h1>

{#if !data.aiReady}
	<p class="mt-6">
		{m.start_no_ai()}
		<a href={resolve('/settings')} class="font-medium underline">{m.start_open_settings()}</a>
	</p>
{/if}
<StartReview />
<form method="POST" action="?/example" class="mt-6">
	<Button type="submit">{m.open_example()}</Button>
</form>

<h2 class="mt-8 mb-4 text-lg font-bold">{m.recent_reviews()}</h2>
{#if data.reviews.length > 0}
	<ReviewList reviews={data.reviews} />
{:else}
	<p>{m.no_reviews()}</p>
{/if}
