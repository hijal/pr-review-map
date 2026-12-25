<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import ReviewList from '#lib/components/ReviewList.svelte';
	import Button from '#lib/components/Button.svelte';
	import StartReview from '#lib/components/StartReview.svelte';
	import type { PageProps } from './$types';
	import { resolve } from '$app/paths';
	import favicon from '#lib/assets/favicon.svg';
	import Icon from '#lib/components/Icon.svelte';

	let { data }: PageProps = $props();

	let paused = $state(false);
</script>

<svelte:head>
	<title>{m.app_name()}</title>
</svelte:head>

<div
	class="animate-enter relative overflow-hidden rounded-xl border border-line bg-surface shadow-xs"
>
	<!-- Subtle ambient animated flow lines behind the hero -->
	<div
		aria-hidden="true"
		class={[
			'pointer-events-none absolute inset-0 overflow-hidden opacity-45',
			paused && 'animations-paused'
		]}
	>
		<svg viewBox="0 0 1000 380" preserveAspectRatio="none" fill="none" class="h-full w-full">
			<path
				d="M -20 75 C 210 75, 310 215, 560 215 C 760 215, 840 110, 1020 110"
				class="stroke-line-subtle"
				stroke-width="1.5"
			/>
			<path
				d="M -20 75 C 210 75, 310 215, 560 215 C 760 215, 840 110, 1020 110"
				class="animate-hero-dash-slow stroke-link/35"
				stroke-width="1.5"
				stroke-dasharray="6 18"
				stroke-linecap="round"
			/>
			<path
				d="M -20 300 C 240 300, 380 155, 620 155 C 800 155, 890 265, 1020 265"
				class="stroke-line-subtle"
				stroke-width="1.5"
			/>
			<path
				d="M -20 300 C 240 300, 380 155, 620 155 C 800 155, 890 265, 1020 265"
				class="animate-hero-dash-slow stroke-success/35"
				stroke-width="1.5"
				stroke-dasharray="6 18"
				stroke-linecap="round"
			/>
		</svg>
	</div>

	<div class="relative grid lg:grid-cols-[minmax(0,1.18fr)_minmax(0,0.92fr)]">
		<div class="px-5 pt-6 pb-6 sm:px-7 sm:pt-7 sm:pb-7">
			<div
				class="inline-flex items-center gap-2 rounded-full border border-line bg-subtle/80 px-2.5 py-1 text-xs font-semibold text-ink shadow-2xs"
			>
				<img src={favicon} alt="" aria-hidden="true" class="size-4 shrink-0" />
				<span>{m.app_name()}</span>
			</div>

			<h1 class="mt-3.5 text-2xl leading-tight font-bold tracking-tight text-ink sm:text-[2rem]">
				{m.home_headline()}
			</h1>

			<p class="mt-2.5 max-w-xl text-sm leading-relaxed text-muted sm:text-[0.95rem]">
				{m.home_subtitle()}
			</p>

			<ul class="mt-4 flex flex-wrap gap-2" aria-hidden="true">
				<li
					class="inline-flex items-center gap-1.5 rounded-full border border-link-line bg-link-bg/60 px-2.5 py-1 text-xs font-medium text-link"
				>
					<svg viewBox="0 0 16 16" fill="currentColor" class="size-3.5">
						<path
							d="M1.75 2.5a.25.25 0 0 0-.25.25v2.5c0 .138.112.25.25.25h2.5a.25.25 0 0 0 .25-.25v-2.5a.25.25 0 0 0-.25-.25h-2.5ZM0 2.75C0 1.784.784 1 1.75 1h2.5c.966 0 1.75.784 1.75 1.75v.5h4v-.5C10 1.784 10.784 1 11.75 1h2.5c.966 0 1.75.784 1.75 1.75v2.5A1.75 1.75 0 0 1 14.25 7h-2.5A1.75 1.75 0 0 1 10 5.25v-.5H6v.5c0 .414-.144.795-.384 1.095l3.01 3.01A1.74 1.74 0 0 1 9.75 9h2.5c.966 0 1.75.784 1.75 1.75v2.5A1.75 1.75 0 0 1 12.25 15h-2.5A1.75 1.75 0 0 1 8 13.25v-2.5c0-.13.014-.257.041-.379l-3.01-3.01A1.74 1.74 0 0 1 4.25 7h-2.5A1.75 1.75 0 0 1 0 5.25v-2.5Zm11.75-.25a.25.25 0 0 0-.25.25v2.5c0 .138.112.25.25.25h2.5a.25.25 0 0 0 .25-.25v-2.5a.25.25 0 0 0-.25-.25h-2.5Zm-2 8a.25.25 0 0 0-.25.25v2.5c0 .138.112.25.25.25h2.5a.25.25 0 0 0 .25-.25v-2.5a.25.25 0 0 0-.25-.25h-2.5Z"
						/>
					</svg>
					{m.map_title()}
				</li>
				<li
					class="inline-flex items-center gap-1.5 rounded-full border border-success-line bg-success-bg/60 px-2.5 py-1 text-xs font-medium text-success"
				>
					<svg viewBox="0 0 16 16" fill="currentColor" class="size-3.5">
						<path
							d="M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0ZM1.5 8a6.5 6.5 0 1 0 13 0 6.5 6.5 0 0 0-13 0Zm4.879-2.773 4.264 2.559a.25.25 0 0 1 0 .428l-4.264 2.559A.25.25 0 0 1 6 10.559V5.442a.25.25 0 0 1 .379-.215Z"
						/>
					</svg>
					{m.tour_title()}
				</li>
				<li
					class="inline-flex items-center gap-1.5 rounded-full border border-attention-line bg-attention-bg/70 px-2.5 py-1 text-xs font-medium text-attention"
				>
					<Icon name="alert" class="size-3.5" />
					{m.findings_title()}
				</li>
				<li
					class="inline-flex items-center gap-1.5 rounded-full border border-accent-line bg-accent-bg/60 px-2.5 py-1 text-xs font-medium text-accent"
				>
					<svg viewBox="0 0 16 16" fill="currentColor" class="size-3.5">
						<path
							d="M7.467.133a1.748 1.748 0 0 1 1.066 0l5.25 1.68A1.75 1.75 0 0 1 15 3.48V7c0 1.566-.32 3.182-1.303 4.682-.983 1.498-2.585 2.813-5.032 3.855a1.697 1.697 0 0 1-1.33 0c-2.447-1.042-4.049-2.357-5.032-3.855C1.32 10.182 1 8.566 1 7V3.48a1.75 1.75 0 0 1 1.217-1.667Zm.61 1.429a.25.25 0 0 0-.153 0l-5.25 1.68a.25.25 0 0 0-.174.238V7c0 1.358.275 2.666 1.057 3.86.784 1.194 2.121 2.34 4.366 3.297a.196.196 0 0 0 .154 0c2.245-.956 3.582-2.104 4.366-3.298C13.225 9.666 13.5 8.36 13.5 7V3.48a.251.251 0 0 0-.174-.237l-5.25-1.68ZM8.75 4.75v3a.75.75 0 0 1-1.5 0v-3a.75.75 0 0 1 1.5 0ZM9 10.5a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z"
						/>
					</svg>
					{m.security_title()}
				</li>
			</ul>

			{#if !data.aiReady}
				<div
					class="mt-5 flex items-start gap-2.5 rounded-md border border-attention-line bg-attention-bg px-4 py-3 text-sm text-ink"
				>
					<Icon name="alert" class="mt-0.5 size-4 shrink-0 text-attention" />
					<p class="min-w-0">
						{m.start_no_ai()}
						<a href={resolve('/settings')} class="font-semibold text-link underline">
							{m.start_open_settings()}
						</a>
					</p>
				</div>
			{/if}

			<StartReview />
		</div>

		<!-- Continuous 5-scene looping PR review pipeline animation -->
		<div
			class={[
				'bg-hero-grid relative flex flex-col justify-between border-t border-line-subtle bg-subtle/60 p-5 lg:border-t-0 lg:border-l lg:p-6',
				paused && 'animations-paused'
			]}
		>
			<!-- Stage timeline pills -->
			<div
				aria-hidden="true"
				class="flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-medium"
			>
				<span class="reel-step reel-s1 rounded-full border px-2 py-0.5">
					{m.files_title()}
				</span>
				<span class="reel-step reel-s2 rounded-full border px-2 py-0.5">
					{m.map_title()}
				</span>
				<span class="reel-step reel-s3 rounded-full border px-2 py-0.5">
					{m.tour_title()}
				</span>
				<span class="reel-step reel-s4 rounded-full border px-2 py-0.5">
					{m.findings_title()} · {m.security_title()}
				</span>
				<span class="reel-step reel-s5 rounded-full border px-2 py-0.5">
					{m.decision_approve()}
				</span>
			</div>

			<!-- Animated 5-scene stage viewport -->
			<div aria-hidden="true" class="relative mx-auto my-4 h-48 w-full max-w-sm">
				<!-- Scene 1: Code Changes / Diff -->
				<div
					class="reel-scene reel-s1 absolute inset-0 flex flex-col justify-center rounded-lg border border-line bg-surface p-3.5 shadow-sm"
				>
					<div class="flex items-center justify-between border-b border-line-subtle pb-2">
						<span class="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-ink">
							<span class="size-2 rounded-full bg-link"></span>
							src/auth/session.ts
						</span>
						<span class="flex items-center gap-1 font-mono text-[11px] font-semibold">
							<span class="text-success">+42</span>
							<span class="text-accent">-8</span>
						</span>
					</div>
					<div class="relative mt-2.5 space-y-1.5 overflow-hidden font-mono text-[10px]">
						<div
							class="reel-scan pointer-events-none absolute inset-x-0 top-0 h-5 rounded bg-link-bg/45"
						></div>
						<div class="flex items-center gap-2 rounded bg-success-bg/60 px-2 py-1 text-success">
							<span>+</span>
							<span class="h-1.5 w-28 rounded-full bg-success/75"></span>
						</div>
						<div class="flex items-center gap-2 rounded bg-success-bg/60 px-2 py-1 text-success">
							<span>+</span>
							<span class="h-1.5 w-36 rounded-full bg-success/65"></span>
						</div>
						<div class="flex items-center gap-2 rounded bg-accent-bg/70 px-2 py-1 text-accent">
							<span>-</span>
							<span class="h-1.5 w-24 rounded-full bg-accent/70"></span>
						</div>
						<div class="flex items-center gap-2 px-2 py-1 text-muted">
							<span>&nbsp;</span>
							<span class="h-1.5 w-20 rounded-full bg-line"></span>
						</div>
					</div>
				</div>

				<!-- Scene 2: Architecture Map -->
				<div
					class="reel-scene reel-s2 absolute inset-0 flex items-center justify-center rounded-lg border border-line bg-surface/95 p-3 shadow-sm"
				>
					<div class="relative h-full w-full">
						<svg viewBox="0 0 320 165" class="h-full w-full overflow-visible" fill="none">
							<path
								d="M 112 42 C 148 42, 152 82, 186 82"
								class="stroke-line-strong/40"
								stroke-width="2"
							/>
							<path
								d="M 112 42 C 148 42, 152 82, 186 82"
								class="animate-hero-dash stroke-link"
								stroke-width="2"
								stroke-dasharray="5 7"
								stroke-linecap="round"
							/>
							<path
								d="M 112 124 C 148 124, 152 86, 186 86"
								class="stroke-line-strong/40"
								stroke-width="2"
							/>
							<path
								d="M 112 124 C 148 124, 152 86, 186 86"
								class="animate-hero-dash stroke-accent"
								stroke-width="2"
								stroke-dasharray="5 7"
								stroke-linecap="round"
							/>
							<circle cx="112" cy="42" r="3" class="fill-link" />
							<circle cx="112" cy="124" r="3" class="fill-accent" />
							<circle cx="186" cy="84" r="3.5" class="fill-success" />
						</svg>

						<div
							class="absolute top-2 left-0 w-[36%] rounded-md border border-line bg-surface p-2 shadow-2xs"
						>
							<div class="flex items-center justify-between gap-1">
								<span class="flex min-w-0 items-center gap-1.5">
									<span class="size-2 shrink-0 rounded-full bg-link"></span>
									<span class="h-1.5 w-10 rounded-full bg-ink/75"></span>
								</span>
								<span class="font-mono text-[10px] font-semibold text-success">+42</span>
							</div>
							<div class="mt-1.5 h-1.5 w-3/4 rounded-full bg-line"></div>
						</div>

						<div
							class="absolute bottom-2 left-0 w-[36%] rounded-md border border-accent-line bg-surface p-2 shadow-2xs"
						>
							<div class="flex items-center justify-between gap-1">
								<span class="flex min-w-0 items-center gap-1.5">
									<span class="size-2 shrink-0 rounded-full bg-accent"></span>
									<span class="h-1.5 w-10 rounded-full bg-ink/75"></span>
								</span>
								<span class="font-mono text-[10px] font-semibold text-accent">!</span>
							</div>
							<div class="mt-1.5 h-1.5 w-2/3 rounded-full bg-accent/35"></div>
						</div>

						<div
							class="animate-hero-glow absolute top-1/2 right-0 w-[36%] -translate-y-1/2 rounded-md border border-link-line bg-surface p-2.5 shadow-xs"
						>
							<div class="flex items-center justify-between gap-1">
								<span class="flex min-w-0 items-center gap-1.5">
									<span class="animate-pulse-dot size-2 shrink-0 rounded-full bg-success"></span>
									<span class="h-1.5 w-10 rounded-full bg-ink/80"></span>
								</span>
								<span class="h-1.5 w-4 shrink-0 rounded-full bg-success/75"></span>
							</div>
							<div class="mt-2 space-y-1">
								<div class="h-1.5 w-4/5 rounded-full bg-line"></div>
								<div class="h-1.5 w-3/5 rounded-full bg-line-subtle"></div>
							</div>
						</div>
					</div>
				</div>

				<!-- Scene 3: Guided Spoken Tour -->
				<div
					class="reel-scene reel-s3 absolute inset-0 flex flex-col justify-between rounded-lg border border-line bg-surface p-3.5 shadow-sm"
				>
					<div class="flex items-center justify-between gap-2">
						<div class="flex items-center gap-1.5">
							<span
								class="inline-flex size-5 items-center justify-center rounded-full border border-success-line bg-success-bg text-[10px] font-bold text-success"
							>
								1
							</span>
							<span class="h-0.5 w-4 rounded-full bg-success"></span>
							<span
								class="animate-hero-glow inline-flex size-5 items-center justify-center rounded-full border border-link-line bg-link-bg text-[10px] font-bold text-link"
							>
								2
							</span>
							<span class="h-0.5 w-4 rounded-full bg-line"></span>
							<span
								class="inline-flex size-5 items-center justify-center rounded-full border border-line bg-subtle text-[10px] font-bold text-muted"
							>
								3
							</span>
						</div>

						<div class="flex h-4 items-center gap-0.5 text-success">
							<span class="reel-wave-1 h-3.5 w-1 rounded-full bg-success"></span>
							<span class="reel-wave-2 h-4 w-1 rounded-full bg-success"></span>
							<span class="reel-wave-3 h-3 w-1 rounded-full bg-success"></span>
							<span class="reel-wave-4 h-3.5 w-1 rounded-full bg-success"></span>
						</div>
					</div>

					<div class="rounded-md border border-link-line/70 bg-link-bg/25 p-2.5">
						<div class="h-2 w-28 rounded-full bg-ink/80"></div>
						<div class="mt-2 space-y-1.5">
							<div class="h-1.5 w-full rounded-full bg-line-strong/45"></div>
							<div class="h-1.5 w-4/5 rounded-full bg-line-strong/35"></div>
						</div>
					</div>

					<div class="flex items-center justify-between">
						<div class="h-1.5 flex-1 overflow-hidden rounded-full bg-line-subtle">
							<div class="h-full w-2/3 rounded-full bg-success"></div>
						</div>
						<span
							class="ml-3 rounded border border-line bg-subtle px-1.5 py-0.5 font-mono text-[10px] text-muted"
						>
							1.0x
						</span>
					</div>
				</div>

				<!-- Scene 4: Findings & Security -->
				<div
					class="reel-scene reel-s4 absolute inset-0 flex flex-col justify-between rounded-lg border border-line bg-surface p-3.5 shadow-sm"
				>
					<div class="rounded-md border border-accent-line bg-accent-bg/45 p-2.5">
						<div class="flex items-center justify-between gap-2">
							<span class="flex items-center gap-1.5 text-[11px] font-semibold text-accent">
								<span class="animate-pulse-dot size-2 rounded-full bg-accent"></span>
								{m.findings_title()}
							</span>
							<span
								class="rounded-full border border-accent-line bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-accent"
							>
								{m.severity_high()}
							</span>
						</div>
						<div class="mt-2 space-y-1">
							<div class="h-1.5 w-4/5 rounded-full bg-accent/45"></div>
							<div class="h-1.5 w-3/5 rounded-full bg-line-strong/40"></div>
						</div>
					</div>

					<div class="grid grid-cols-3 gap-1.5 pt-1 text-center text-[10px] font-medium">
						<div
							class="rounded-md border border-success-line bg-success-bg/50 px-1.5 py-1.5 text-success"
						>
							{m.reach_secrets()}
						</div>
						<div
							class="rounded-md border border-success-line bg-success-bg/50 px-1.5 py-1.5 text-success"
						>
							{m.reach_files()}
						</div>
						<div
							class="rounded-md border border-attention-line bg-attention-bg/60 px-1.5 py-1.5 text-attention"
						>
							{m.reach_internet()}
						</div>
					</div>
				</div>

				<!-- Scene 5: Final Verdict -->
				<div
					class="reel-scene reel-s5 absolute inset-0 flex flex-col justify-between rounded-lg border border-success-line bg-surface p-3.5 shadow-sm"
				>
					<div class="flex items-center justify-between gap-2">
						<span
							class="inline-flex items-center gap-1.5 rounded-full border border-success-line bg-success-bg px-2.5 py-1 text-xs font-semibold text-success"
						>
							<Icon name="check" class="size-3.5" />
							{m.decision_approve()}
						</span>
						<span class="font-mono text-[11px] text-muted">12 · +184 -42</span>
					</div>

					<div class="space-y-1.5">
						<div class="h-2 w-3/4 rounded-full bg-ink/80"></div>
						<div class="h-1.5 w-full rounded-full bg-line"></div>
					</div>

					<div>
						<div class="flex h-2 w-full gap-1 overflow-hidden rounded-full bg-subtle">
							<span class="h-full flex-2 rounded-full bg-accent"></span>
							<span class="h-full flex-2 rounded-full bg-attention"></span>
							<span class="h-full flex-5 rounded-full bg-success"></span>
						</div>
						<div class="mt-2 flex items-center justify-between text-[10px] text-muted">
							<span class="flex items-center gap-1">
								<span class="size-1.5 rounded-full bg-accent"></span>
								{m.lines_high()}
							</span>
							<span class="flex items-center gap-1">
								<span class="size-1.5 rounded-full bg-attention"></span>
								{m.lines_medium()}
							</span>
							<span class="flex items-center gap-1">
								<span class="size-1.5 rounded-full bg-success"></span>
								{m.lines_low()}
							</span>
						</div>
					</div>
				</div>
			</div>

			<!-- Smooth looping playback bar -->
			<div class="mx-auto flex w-full max-w-sm items-center gap-1">
				<div aria-hidden="true" class="h-1 flex-1 overflow-hidden rounded-full bg-line-subtle">
					<div class="reel-progress h-full w-full rounded-full bg-link"></div>
				</div>
				<button
					type="button"
					class="inline-flex size-11 cursor-pointer items-center justify-center rounded-md text-muted transition-colors duration-150 hover:bg-control-hover hover:text-ink motion-reduce:hidden"
					aria-label={paused ? m.tour_play() : m.tour_pause()}
					onclick={() => (paused = !paused)}
				>
					<Icon name={paused ? 'play' : 'pause'} class="size-3.5" />
				</button>
			</div>
		</div>
	</div>

	<div
		class="relative flex flex-wrap items-center justify-between gap-3 border-t border-line-subtle bg-subtle/85 px-5 py-3.5 sm:px-7"
	>
		<form method="POST" action="?/example">
			<Button type="submit">
				<svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" class="size-4 text-muted">
					<path
						d="M0 1.75A.75.75 0 0 1 .75 1h4.253c1.227 0 2.317.59 3 1.501A3.743 3.743 0 0 1 11.006 1h4.245a.75.75 0 0 1 .75.75v10.5a.75.75 0 0 1-.75.75h-4.507a2.25 2.25 0 0 0-1.591.659l-.622.621a.75.75 0 0 1-1.06 0l-.622-.621A2.25 2.25 0 0 0 5.258 13H.75a.75.75 0 0 1-.75-.75Zm7.251 10.324.004-5.073-.002-2.253A2.25 2.25 0 0 0 5.003 2.5H1.5v9h3.757a3.75 3.75 0 0 1 1.994.574ZM8.755 4.75l-.004 7.322a3.752 3.752 0 0 1 1.992-.572H14.5v-9h-3.495a2.25 2.25 0 0 0-2.25 2.25Z"
					/>
				</svg>
				{m.open_example()}
			</Button>
		</form>

		<div class="flex flex-wrap items-center gap-1">
			<a
				href={resolve('/import')}
				class="inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 text-sm font-medium text-muted transition-colors duration-150 hover:bg-control-hover hover:text-ink motion-reduce:transition-none"
			>
				<Icon name="upload" class="size-4" />
				{m.nav_import()}
			</a>
			<a
				href={resolve('/settings')}
				class="inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 text-sm font-medium text-muted transition-colors duration-150 hover:bg-control-hover hover:text-ink motion-reduce:transition-none"
			>
				<Icon name="gear" class="size-4" />
				{m.nav_settings()}
			</a>
		</div>
	</div>
</div>

<section class="animate-enter-delay-1 mt-8">
	<div class="mb-3 flex flex-wrap items-center justify-between gap-2">
		<div class="flex items-center gap-2">
			<h2 class="text-base font-semibold tracking-tight text-ink">{m.recent_reviews()}</h2>
			{#if data.reviews.length > 0}
				<span
					class="rounded-full border border-line bg-subtle px-2 py-0.5 text-xs font-medium text-muted tabular-nums"
				>
					{data.reviews.length}
				</span>
			{/if}
		</div>
		{#if data.reviews.length > 0}
			<a
				href={resolve('/reviews')}
				class="inline-flex min-h-11 items-center gap-1 rounded-md px-2 text-sm font-medium text-link transition-colors duration-150 hover:bg-link-bg/40 hover:underline motion-reduce:transition-none"
			>
				{m.all_reviews()}
				<Icon name="arrow-right" class="size-3.5" />
			</a>
		{/if}
	</div>

	{#if data.reviews.length > 0}
		<ReviewList reviews={data.reviews} />
	{:else}
		<div
			class="flex flex-col items-center rounded-lg border border-dashed border-line bg-subtle/40 px-5 py-10 text-center"
		>
			<div
				class="mb-3 flex size-10 items-center justify-center rounded-full border border-line bg-surface text-muted shadow-2xs"
			>
				<Icon name="pull-request" class="size-4" />
			</div>
			<p class="max-w-md text-sm text-muted">{m.no_reviews()}</p>
		</div>
	{/if}
</section>
