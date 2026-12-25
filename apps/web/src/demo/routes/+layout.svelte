<script lang="ts">
	import '../../routes/layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import ThemeToggle from '#lib/components/ThemeToggle.svelte';
	import BackToTop from '#lib/components/BackToTop.svelte';

	let { children }: { children: Snippet } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<header class="z-20 border-b border-line bg-subtle sm:sticky sm:top-0">
	<nav
		aria-label={m.nav_label()}
		class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 px-4"
	>
		<a
			href={resolve('/')}
			class="flex size-11 items-center justify-center rounded-md transition-opacity hover:opacity-85 motion-reduce:transition-none"
		>
			<img src={favicon} alt={m.app_name()} class="size-7 shrink-0" />
		</a>
		<div class="flex items-center gap-1">
			<a
				href="https://github.com/hijal/pr-review-map"
				class="flex min-h-11 items-center px-2 text-sm font-medium text-muted transition-colors hover:text-ink motion-reduce:transition-none"
			>
				{m.demo_source()}
			</a>
			<ThemeToggle />
		</div>
	</nav>
</header>

<main class="mx-auto max-w-5xl px-4 py-8">
	{@render children()}
</main>

<BackToTop />
