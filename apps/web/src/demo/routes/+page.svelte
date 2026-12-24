<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
</script>

<svelte:head>
	<title>{m.app_name()}</title>
</svelte:head>

<div class="rounded-lg border border-line bg-surface p-6 shadow-2xs">
	<h1 class="text-2xl font-semibold tracking-tight text-ink">{m.app_name()}</h1>
	<p class="mt-3 text-sm leading-relaxed text-ink">{m.demo_intro()}</p>
	<p class="mt-3 rounded-md border border-link-line bg-link-bg px-4 py-3 text-sm text-ink">
		{m.demo_notice()}
	</p>
	<a
		href={resolve('/reviews/[id]', { id: 'example' })}
		class="mt-5 inline-flex min-h-11 items-center rounded-md border border-primary bg-primary px-4 text-sm font-semibold text-white shadow-2xs transition-colors hover:bg-primary-hover motion-reduce:transition-none"
	>
		{m.open_example()}
	</a>
</div>
