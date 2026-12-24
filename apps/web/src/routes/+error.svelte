<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';

	const missing = $derived(page.status === 404);
</script>

<svelte:head>
	<title>{missing ? m.not_found_title() : m.error_title()} · {m.app_name()}</title>
</svelte:head>

<h1 class="text-2xl font-bold">{missing ? m.not_found_title() : m.error_title()}</h1>
<p class="mt-2">{missing ? m.not_found_next() : m.error_next()}</p>
<a href={resolve('/reviews')} class="mt-4 inline-flex min-h-11 items-center font-medium underline">
	{m.all_reviews()}
</a>
