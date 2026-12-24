<script lang="ts">
	import '../../routes/layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';

	let { children }: { children: Snippet } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<header class="border-b border-line">
	<nav aria-label={m.nav_label()} class="mx-auto flex max-w-5xl flex-wrap gap-x-2 px-4">
		<a href={resolve('/')} class="flex min-h-11 items-center px-2 font-medium">{m.app_name()}</a>
		<a
			href="https://github.com/hijal/pr-review-map"
			class="flex min-h-11 items-center px-2 font-medium"
		>
			{m.demo_source()}
		</a>
	</nav>
</header>

<main class="mx-auto max-w-5xl px-4 py-8">
	{@render children()}
</main>
