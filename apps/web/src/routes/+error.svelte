<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';

	const missing = $derived(page.status === 404);
</script>

<svelte:head>
	<title>{missing ? m.not_found_title() : m.error_title()} · {m.app_name()}</title>
</svelte:head>

<div class="rounded-lg border border-line bg-surface p-6 shadow-2xs">
	<h1 class="text-2xl font-semibold tracking-tight text-ink">
		{missing ? m.not_found_title() : m.error_title()}
	</h1>
	<p class="mt-2 text-sm text-muted">{missing ? m.not_found_next() : m.error_next()}</p>
	<a
		href={resolve('/reviews')}
		class="mt-4 inline-flex min-h-11 items-center rounded-md border border-line bg-control px-4 text-sm font-medium text-ink shadow-2xs hover:border-line-strong hover:bg-control-hover"
	>
		{m.all_reviews()}
	</a>
</div>
