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

<header class="border-b border-line bg-subtle">
	<div class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 px-4">
		<a
			href={resolve('/')}
			class="flex min-h-11 items-center gap-2 text-sm font-semibold tracking-tight text-ink hover:text-link"
		>
			<svg viewBox="0 0 16 16" aria-hidden="true" class="size-4 shrink-0 fill-current text-muted">
				<path
					d="M1.5 3.25a2.25 2.25 0 1 1 3 2.122v5.256a2.251 2.251 0 1 1-1.5 0V5.372A2.25 2.25 0 0 1 1.5 3.25Zm5.677-.177L9.573.677A.25.25 0 0 1 10 .854V2.5h1A2.5 2.5 0 0 1 13.5 5v5.628a2.251 2.251 0 1 1-1.5 0V5a1 1 0 0 0-1-1h-1v1.646a.25.25 0 0 1-.427.177L7.177 3.427a.25.25 0 0 1 0-.354ZM3.75 2.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm0 9.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm8.25.75a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0Z"
				/>
			</svg>
			<span>{m.app_name()}</span>
		</a>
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
	</div>
</header>

<main class="mx-auto max-w-5xl px-4 py-8">
	{@render children()}
</main>
