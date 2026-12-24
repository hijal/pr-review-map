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

<form class={pullRequest ? 'mt-4' : 'mt-6'} onsubmit={submit}>
	{#if !pullRequest}
		<label for={id} class="mb-2 block font-medium">{m.start_label()}</label>
	{/if}
	<div class="flex flex-wrap gap-3">
		{#if !pullRequest}
			<input
				{id}
				type="url"
				required
				maxlength="500"
				bind:value={typedLink}
				oninput={() => (privateProvider = '')}
				class="min-h-11 min-w-0 flex-1 basis-60 rounded border border-ink px-3"
			/>
		{/if}
		<Button type="submit" disabled={starting}>
			{starting ? m.starting() : label}
		</Button>
	</div>
	{#if problem}
		<p role="alert" class="mt-3 font-medium wrap-anywhere">{problem}</p>
	{/if}
	{#if privateProvider}
		<div class="mt-3">
			<Button type="button" disabled={starting} onclick={() => start(true)}>
				{m.start_private_button()}
			</Button>
		</div>
	{/if}
</form>
