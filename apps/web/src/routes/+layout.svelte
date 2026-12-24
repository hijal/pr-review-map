<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';

	let { children }: LayoutProps = $props();

	const links = [
		{ href: resolve('/'), label: m.nav_home() },
		{ href: resolve('/reviews'), label: m.nav_reviews() },
		{ href: resolve('/import'), label: m.nav_import() },
		{ href: resolve('/settings'), label: m.nav_settings() }
	];
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<header class="border-b border-line">
	<nav aria-label={m.nav_label()} class="mx-auto flex max-w-5xl flex-wrap gap-x-2 px-4">
		{#each links as link (link.href)}
			<a
				href={link.href}
				aria-current={page.url.pathname === link.href ? 'page' : undefined}
				class="flex min-h-11 items-center px-2 font-medium aria-[current=page]:underline"
			>
				{link.label}
			</a>
		{/each}
	</nav>
</header>

<main class="mx-auto max-w-5xl px-4 py-8">
	{@render children()}
</main>
