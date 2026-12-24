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

<div class="animate-enter flex flex-wrap items-center gap-2.5">
	<h1 class="text-2xl font-semibold tracking-tight text-ink">{m.all_reviews()}</h1>
	<span
		class="rounded-full border border-line bg-subtle px-2.5 py-0.5 text-xs font-medium text-muted tabular-nums"
	>
		{data.reviews.length}
	</span>
</div>

<form
	class="animate-enter-delay-1 my-6 rounded-lg border border-line bg-subtle/60 p-4 shadow-2xs"
	role="search"
>
	<label for="search" class="mb-1.5 block text-sm font-medium text-ink">{m.search_label()}</label>
	<div class="flex flex-wrap gap-2.5">
		<div class="relative min-w-0 flex-1 basis-48">
			<svg
				aria-hidden="true"
				viewBox="0 0 16 16"
				fill="currentColor"
				class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
			>
				<path
					d="M10.68 11.74a6 6 0 0 1-7.922-8.982 6 6 0 0 1 8.982 7.922l3.04 3.04a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215ZM11.5 7a4.499 4.499 0 1 0-8.997 0A4.499 4.499 0 0 0 11.5 7Z"
				/>
			</svg>
			<input
				id="search"
				name="q"
				type="search"
				value={data.search}
				class="min-h-11 w-full rounded-md border border-line bg-surface pr-3 pl-9 text-sm text-ink shadow-2xs transition-colors duration-150 hover:border-line-strong motion-reduce:transition-none"
			/>
		</div>
		<Button type="submit">{m.search_button()}</Button>
	</div>
</form>

<div class="animate-enter-delay-2">
	{#if data.reviews.length > 0}
		<ReviewList reviews={data.reviews} />
	{:else}
		<div
			class="flex flex-col items-center rounded-lg border border-dashed border-line bg-subtle/40 px-5 py-10 text-center"
		>
			<div
				class="mb-3 flex size-10 items-center justify-center rounded-full border border-line bg-surface text-muted shadow-2xs"
			>
				<svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" class="size-4">
					<path
						d="M10.68 11.74a6 6 0 0 1-7.922-8.982 6 6 0 0 1 8.982 7.922l3.04 3.04a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215ZM11.5 7a4.499 4.499 0 1 0-8.997 0A4.499 4.499 0 0 0 11.5 7Z"
					/>
				</svg>
			</div>
			<p class="max-w-md text-sm text-muted">
				{data.search ? m.no_matches() : m.no_reviews()}
			</p>
		</div>
	{/if}
</div>
