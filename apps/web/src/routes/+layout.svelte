<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import ThemeToggle from '#lib/components/ThemeToggle.svelte';
	import BackToTop from '#lib/components/BackToTop.svelte';

	let { data, children }: LayoutProps = $props();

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

<header class="z-20 border-b border-line bg-subtle sm:sticky sm:top-0">
	<div class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 px-4">
		<a
			href={resolve('/')}
			class="flex size-11 items-center justify-center rounded-md transition-opacity hover:opacity-85 motion-reduce:transition-none"
		>
			<img src={favicon} alt={m.app_name()} class="size-7 shrink-0" />
		</a>
		<div class="flex flex-wrap items-center gap-1">
			<nav aria-label={m.nav_label()} class="-mb-px flex flex-wrap gap-1">
				{#each links as link (link.href)}
					<a
						href={link.href}
						aria-current={page.url.pathname === link.href ? 'page' : undefined}
						class="flex min-h-11 items-center border-b-2 border-transparent px-3 text-sm font-medium text-muted transition-colors hover:border-line-strong hover:text-ink aria-[current=page]:border-accent aria-[current=page]:font-semibold aria-[current=page]:text-ink motion-reduce:transition-none"
					>
						{link.label}
					</a>
				{/each}
			</nav>
			<ThemeToggle initial={data.theme} />
		</div>
	</div>
</header>

<main class="mx-auto max-w-5xl px-4 py-8">
	{@render children()}
</main>

<BackToTop />
