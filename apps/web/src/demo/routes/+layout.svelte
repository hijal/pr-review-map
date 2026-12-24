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

<header class="border-b border-line bg-subtle">
	<nav
		aria-label={m.nav_label()}
		class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 px-4"
	>
		<a
			href={resolve('/')}
			class="flex min-h-11 items-center gap-2 text-sm font-semibold tracking-tight text-ink hover:text-link"
		>
			<img src={favicon} alt="" class="size-6 shrink-0" />
			<span>{m.app_name()}</span>
		</a>
		<a
			href="https://github.com/hijal/pr-review-map"
			class="flex min-h-11 items-center px-2 text-sm font-medium text-muted transition-colors hover:text-ink motion-reduce:transition-none"
		>
			{m.demo_source()}
		</a>
	</nav>
</header>

<main class="mx-auto max-w-5xl px-4 py-8">
	{@render children()}
</main>
