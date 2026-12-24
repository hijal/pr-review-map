<script lang="ts">
	import type { NewReviewFailure } from '@pr-review-map/core';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Button from '#lib/components/Button.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';

	const id = $props.id();

	let link = $state('');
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
				body: JSON.stringify({ link, sendPrivate })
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
			problem = m.start_failed();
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
		return m.start_failed();
	}
</script>

<form class="mt-6" onsubmit={submit}>
	<label for={id} class="mb-2 block font-medium">{m.start_label()}</label>
	<div class="flex flex-wrap gap-3">
		<input
			{id}
			type="url"
			required
			maxlength="500"
			bind:value={link}
			oninput={() => (privateProvider = '')}
			class="min-h-11 min-w-0 flex-1 basis-60 rounded border border-ink px-3"
		/>
		<Button type="submit" disabled={starting}>
			{starting ? m.starting() : m.start_button()}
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
