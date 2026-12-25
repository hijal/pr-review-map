<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { nextTheme, parseTheme, readThemeCookie, THEME_COOKIE, type Theme } from '#lib/theme.ts';
	import { untrack } from 'svelte';

	const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60;

	const themeLabels: Record<Theme, () => string> = {
		system: m.theme_system,
		light: m.theme_light,
		dark: m.theme_dark
	};

	let { initial = 'system' }: { initial?: Theme } = $props();

	let theme = $state<Theme>(untrack(() => initial));

	const following = $derived(nextTheme(theme));
	const label = $derived(
		m.theme_switch({ current: themeLabels[theme](), next: themeLabels[following]() })
	);

	$effect(() => {
		const active = parseTheme(document.documentElement.dataset.theme);
		theme = active === 'system' ? readThemeCookie(document.cookie) : active;
		document.documentElement.dataset.theme = theme;
	});

	function toggle() {
		const next = nextTheme(theme);
		theme = next;
		document.documentElement.dataset.theme = next;
		document.cookie = `${THEME_COOKIE}=${next}; path=/; max-age=${ONE_YEAR_SECONDS}; samesite=lax`;
	}
</script>

<button
	type="button"
	aria-label={label}
	title={label}
	onclick={toggle}
	class="inline-flex size-11 cursor-pointer items-center justify-center rounded-md text-muted transition-colors duration-150 hover:bg-control-hover hover:text-ink motion-reduce:transition-none"
>
	{#if theme === 'light'}
		<svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" class="size-4">
			<path
				d="M8 12a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm0-1.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm5.657-8.157a.75.75 0 0 1 0 1.061l-1.061 1.06a.749.749 0 0 1-1.275-.326.749.749 0 0 1 .215-.734l1.06-1.06a.75.75 0 0 1 1.06 0Zm-9.193 9.193a.75.75 0 0 1 0 1.06l-1.06 1.061a.75.75 0 1 1-1.061-1.06l1.06-1.061a.75.75 0 0 1 1.061 0ZM8 0a.75.75 0 0 1 .75.75v1.5a.75.75 0 0 1-1.5 0V.75A.75.75 0 0 1 8 0ZM3 8a.75.75 0 0 1-.75.75H.75a.75.75 0 0 1 0-1.5h1.5A.75.75 0 0 1 3 8Zm13 0a.75.75 0 0 1-.75.75h-1.5a.75.75 0 0 1 0-1.5h1.5A.75.75 0 0 1 16 8Zm-8 5a.75.75 0 0 1 .75.75v1.5a.75.75 0 0 1-1.5 0v-1.5A.75.75 0 0 1 8 13Zm3.536-1.464a.75.75 0 0 1 1.06 0l1.061 1.06a.75.75 0 0 1-1.06 1.061l-1.061-1.06a.75.75 0 0 1 0-1.061ZM2.343 2.343a.75.75 0 0 1 1.061 0l1.06 1.061a.751.751 0 0 1-.018 1.042.751.751 0 0 1-1.042.018l-1.06-1.06a.75.75 0 0 1 0-1.06Z"
			/>
		</svg>
	{:else if theme === 'dark'}
		<svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" class="size-4">
			<path
				d="M9.598 1.591a.749.749 0 0 1 .785-.175 7.001 7.001 0 1 1-8.967 8.967.75.75 0 0 1 .961-.96 5.5 5.5 0 0 0 7.046-7.046.75.75 0 0 1 .175-.786Zm1.616 1.945a7 7 0 0 1-7.678 7.678 5.499 5.499 0 1 0 7.678-7.678Z"
			/>
		</svg>
	{:else}
		<svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" class="size-4">
			<path
				d="M0 2.75C0 1.784.784 1 1.75 1h12.5c.966 0 1.75.784 1.75 1.75v8.5A1.75 1.75 0 0 1 14.25 13h-3.75v1.5h1.75a.75.75 0 0 1 0 1.5h-8.5a.75.75 0 0 1 0-1.5H5.5V13H1.75A1.75 1.75 0 0 1 0 11.25Zm1.75-.25a.25.25 0 0 0-.25.25v8.5c0 .138.112.25.25.25h12.5a.25.25 0 0 0 .25-.25v-8.5a.25.25 0 0 0-.25-.25ZM7 13v1.5h2V13Z"
			/>
		</svg>
	{/if}
</button>
