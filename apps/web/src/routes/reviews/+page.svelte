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

<h1 class="text-2xl font-semibold tracking-tight text-ink">{m.all_reviews()}</h1>

<form class="my-6 rounded-lg border border-line bg-subtle/60 p-4" role="search">
	<label for="search" class="mb-1.5 block text-sm font-medium text-ink">{m.search_label()}</label>
	<div class="flex flex-wrap gap-2.5">
		<input
			id="search"
			name="q"
			type="search"
			value={data.search}
			class="min-h-11 min-w-0 flex-1 basis-48 rounded-md border border-line bg-surface px-3 text-sm text-ink shadow-2xs hover:border-line-strong"
		/>
		<Button type="submit">{m.search_button()}</Button>
	</div>
</form>

{#if data.reviews.length > 0}
	<ReviewList reviews={data.reviews} />
{:else}
	<p class="rounded-lg border border-line bg-subtle/40 px-4 py-8 text-center text-sm text-muted">
		{data.search ? m.no_matches() : m.no_reviews()}
	</p>
{/if}
