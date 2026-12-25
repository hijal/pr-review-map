<script lang="ts">
	import type { NewReviewFailure } from '@pr-review-map/core';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Button from '#lib/components/Button.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import Icon from '#lib/components/Icon.svelte';
	import SetupModal from '#lib/components/SetupModal.svelte';

	type Props = { pullRequest?: string; label?: string; isRepeat?: boolean };

	// With a pull request there is only a button, without one the person types a link
	let { pullRequest, label = m.start_button(), isRepeat = false }: Props = $props();
	const id = $props.id();

	let typedLink = $state('');
	const link = $derived(pullRequest ?? typedLink);
	let starting = $state(false);
	let problem = $state('');
	let privateProvider = $state('');
	let isSettingUp = $state(false);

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
				if (failure.reason === 'ai-not-set-up') {
					isSettingUp = true;
					return;
				}
				problem = describe(failure);
				privateProvider = failure.provider ?? '';
			}
		} catch {
			problem = m.start_no_answer();
		} finally {
			starting = false;
		}
	}

	function describe({ reason, resetsAt, provider, keyName }: NewReviewFailure) {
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
		if (reason === 'missing-key' && keyName) {
			return m.key_missing({ name: keyName });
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

	function finishSetup(isSaved: boolean) {
		isSettingUp = false;
		if (isSaved) {
			void start(false);
		}
	}
</script>

<form class={pullRequest ? 'mt-3' : 'mt-5'} onsubmit={submit}>
	{#if !pullRequest}
		<label for={id} class="mb-1.5 block text-sm font-medium text-ink">{m.start_label()}</label>
	{/if}
	<div class="flex flex-wrap gap-2.5">
		{#if !pullRequest}
			<div class="relative min-w-0 flex-1 basis-64">
				<Icon
					name="pull-request"
					class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
				/>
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
				<Icon name="arrow-right" class="size-4" />
			{/if}
		</Button>
	</div>
	{#if problem}
		<div
			role="alert"
			class="animate-reveal mt-3 flex items-start gap-2.5 rounded-md border border-accent-line bg-accent-bg px-3.5 py-2.5 text-sm font-medium wrap-anywhere text-accent"
		>
			<Icon name="x-circle" class="mt-0.5 size-4 shrink-0" />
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

{#if isSettingUp}
	<SetupModal saveLabel={m.setup_save()} onclose={finishSetup} />
{/if}
