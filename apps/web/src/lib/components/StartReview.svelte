<script lang="ts">
	import type { NewReviewFailure } from '@pr-review-map/core';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Button from '#lib/components/Button.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';

	type Props = { pullRequest?: string; label?: string; isRepeat?: boolean };

	// With a pull request there is only a button, without one the person types a link
	let { pullRequest, label = m.start_button(), isRepeat = false }: Props = $props();
	const id = $props.id();

	let typedLink = $state('');
	const link = $derived(pullRequest ?? typedLink);
	let starting = $state(false);
	let problem = $state('');
	let privateProvider = $state('');

	function submit(event: SubmitEvent) {
		event.preventDefault();
		return start(false);
	}

	async function start(sendPrivate: boolean) {
		privateProvider = '';
		starting = true;
		problem = '';
		try {
			const response = await fetch('/api/reviews', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ link, sendPrivate, isRepeat })
			});
			if (response.ok) {
				const review = (await response.json()) as { id: string };
				await goto(resolve('/reviews/[id]', review));
			} else {
				const failure = (await response.json()) as NewReviewFailure;
				problem = describe(failure);
				privateProvider = failure.provider ?? '';
			}
		} catch {
			problem = m.start_no_answer();
		} finally {
			starting = false;
		}
	}

	function describe({ reason, resetsAt, provider }: NewReviewFailure) {
		if (reason === 'bad-link') {
			return m.start_bad_link();
		}
		if (reason === 'no-access') {
			return `${m.problem_no_access()}. ${m.problem_no_access_next()}`;
		}
		if (reason === 'github-limit' && resetsAt) {
			const time = new Date(resetsAt).toLocaleTimeString(getLocale(), { timeStyle: 'short' });
			return m.github_limit_until({ time });
		}
		if (reason === 'ai-not-set-up') {
			return m.start_no_ai_short();
		}
		if (reason === 'private-not-allowed') {
			return m.start_private_blocked();
		}
		if (reason === 'confirm-private' && provider) {
			return m.start_private_confirm({ provider });
		}
		if (reason === 'too-large') {
			return m.start_too_large();
		}
		if (reason === 'github-unreachable') {
			return m.start_failed();
		}
		return m.start_github_error();
	}
</script>

<form class={pullRequest ? 'mt-3' : 'mt-5'} onsubmit={submit}>
	{#if !pullRequest}
		<label for={id} class="mb-1.5 block text-sm font-medium text-ink">{m.start_label()}</label>
	{/if}
	<div class="flex flex-wrap gap-2.5">
		{#if !pullRequest}
			<div class="relative min-w-0 flex-1 basis-64">
				<svg
					aria-hidden="true"
					viewBox="0 0 16 16"
					fill="currentColor"
					class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
				>
					<path
						d="M1.5 3.25a2.25 2.25 0 1 1 3 2.122v5.256a2.251 2.251 0 1 1-1.5 0V5.372A2.25 2.25 0 0 1 1.5 3.25Zm5.677-.177L9.573.677A.25.25 0 0 1 10 .854V2.5h1A2.5 2.5 0 0 1 13.5 5v5.628a2.251 2.251 0 1 1-1.5 0V5a1 1 0 0 0-1-1h-1v1.646a.25.25 0 0 1-.427.177L7.177 3.427a.25.25 0 0 1 0-.354ZM3.75 2.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm0 9.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm8.25.75a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0Z"
					/>
				</svg>
				<input
					{id}
					type="url"
					required
					maxlength="500"
					placeholder="https://github.com/owner/repo/pull/123"
					bind:value={typedLink}
					oninput={() => (privateProvider = '')}
					class="min-h-11 w-full rounded-md border border-line bg-surface pr-3 pl-9 text-sm text-ink shadow-2xs transition-colors duration-150 placeholder:text-muted hover:border-line-strong motion-reduce:transition-none"
				/>
			</div>
		{/if}
		<Button type="submit" variant={pullRequest ? 'default' : 'primary'} disabled={starting}>
			{starting ? m.starting() : label}
			{#if !pullRequest && !starting}
				<svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" class="size-4">
					<path
						d="M8.22 2.97a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042l2.97-2.97H3.75a.75.75 0 0 1 0-1.5h7.44L8.22 4.03a.75.75 0 0 1 0-1.06Z"
					/>
				</svg>
			{/if}
		</Button>
	</div>
	{#if problem}
		<div
			role="alert"
			class="animate-reveal mt-3 flex items-start gap-2.5 rounded-md border border-accent-line bg-accent-bg px-3.5 py-2.5 text-sm font-medium wrap-anywhere text-accent"
		>
			<svg
				aria-hidden="true"
				viewBox="0 0 16 16"
				fill="currentColor"
				class="mt-0.5 size-4 shrink-0"
			>
				<path
					d="M2.343 13.657A8 8 0 1 1 13.658 2.343 8 8 0 0 1 2.343 13.657ZM6.03 4.97a.751.751 0 0 0-1.042.018.751.751 0 0 0-.018 1.042L6.94 8 4.97 9.97a.749.749 0 0 0 .326 1.275.749.749 0 0 0 .734-.215L8 9.06l1.97 1.97a.749.749 0 0 0 1.275-.326.749.749 0 0 0-.215-.734L9.06 8l1.97-1.97a.749.749 0 0 0-.326-1.275.749.749 0 0 0-.734.215L8 6.94Z"
				/>
			</svg>
			<span>{problem}</span>
		</div>
	{/if}
	{#if privateProvider}
		<div class="animate-reveal mt-3">
			<Button type="button" variant="primary" disabled={starting} onclick={() => start(true)}>
				{m.start_private_button()}
			</Button>
		</div>
	{/if}
</form>
