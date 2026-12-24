<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import ReviewList from '#lib/components/ReviewList.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{m.all_reviews()} · {m.app_name()}</title>
</svelte:head>

<h1 class="text-2xl font-bold">{m.all_reviews()}</h1>

<form class="my-6" role="search">
	<label for="search" class="mb-2 block font-medium">{m.search_label()}</label>
	<div class="flex flex-wrap gap-3">
		<input
			id="search"
			name="q"
			type="search"
			value={data.search}
			class="min-h-11 min-w-0 flex-1 basis-48 rounded border border-ink px-3"
		/>
		<Button type="submit">{m.search_button()}</Button>
	</div>
</form>

{#if data.reviews.length > 0}
	<ReviewList reviews={data.reviews} />
{:else}
	<p>{data.search ? m.no_matches() : m.no_reviews()}</p>
{/if}
