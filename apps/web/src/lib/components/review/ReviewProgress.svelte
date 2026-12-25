<script lang="ts">
	import type {
		ModelChoice,
		ReviewEstimate,
		ReviewProblem,
		ReviewStatus,
		ReviewStep
	} from '@pr-review-map/core';
	import { invalidateAll } from '$app/navigation';
	import Button from '#lib/components/Button.svelte';
	import StartReview from '#lib/components/StartReview.svelte';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { m } from '#lib/paraglide/messages.js';
	import { problemNotices, type Notice } from '#lib/problem-notices.ts';

	type Props = {
		reviewId: string;
		pullRequest: string | undefined;
		status: ReviewStatus;
		step: ReviewStep | null;
		stepDone: number;
		stepTotal: number;
		problem: ReviewProblem | null;
		retryAt: Date | null;
		estimate: ReviewEstimate | null;
		provider: string | null;
		model: string | null;
		activeModel: ModelChoice | null;
		workerRunning: boolean;
	};

	let {
		reviewId,
		pullRequest,
		status,
		step,
		stepDone,
		stepTotal,
		problem,
		retryAt,
		estimate,
		provider,
		model,
		activeModel,
		workerRunning
	}: Props = $props();

	const stepLabels: Record<ReviewStep, () => string> = {
		collect: m.step_collect,
		analyze: m.step_analyze,
		verify: m.step_verify,
		map: m.step_map
	};

	const REFRESH_MS = 3000;
	const timeFormat = new Intl.DateTimeFormat(getLocale(), {
		dateStyle: 'medium',
		timeStyle: 'short'
	});

	const numberFormat = new Intl.NumberFormat(getLocale());

	const notice = $derived.by((): Notice => {
		if (status === 'waiting') {
			return { title: m.progress_waiting, next: m.progress_waiting_next };
		}
		if (status === 'running') {
			return { title: m.progress_running, next: m.progress_running_next };
		}
		return problemNotices[problem ?? 'unexpected'];
	});

	const active = $derived(status === 'waiting' || status === 'running');
	const unfinished = $derived(active || retryAt !== null);

	$effect(() => {
		if (!unfinished) {
			return;
		}
		let timer: ReturnType<typeof setInterval> | undefined;
		const stopChecking = () => {
			clearInterval(timer);
			timer = undefined;
		};
		const source = new EventSource(`/api/reviews/${reviewId}/events`);
		source.onopen = stopChecking;
		source.onmessage = () => void invalidateAll();
		source.onerror = () => {
			timer ??= setInterval(() => void invalidateAll(), REFRESH_MS);
		};
		return () => {
			source.close();
			stopChecking();
		};
	});

	const canResume = $derived(!active && provider !== null && problem !== 'new-commit');
	let resumeFailed = $state(false);
	// "Try again" keeps the old model, so a new one needs a new review
	const newModel = $derived(
		canResume && (activeModel?.provider !== provider || activeModel?.model !== model)
			? activeModel
			: null
	);

	async function resume() {
		try {
			const response = await fetch(`/api/reviews/${reviewId}/resume`, { method: 'POST' });
			resumeFailed = !response.ok;
		} catch {
			resumeFailed = true;
		}
		await invalidateAll();
	}
	const statusBanner = $derived.by(() => {
		if (status === 'running') {
			return 'border-link-line bg-link-bg';
		}
		if (status === 'paused') {
			return 'border-attention-line bg-attention-bg';
		}
		if (status === 'failed') {
			return 'border-accent-line bg-accent-bg';
		}
		return 'border-line bg-subtle';
	});
</script>

<div class="mt-6 rounded-lg border border-line bg-surface p-5 shadow-2xs">
	<div role="status" class={['rounded-md border px-4 py-3.5', statusBanner]}>
		<h2 class="text-base font-semibold text-ink">{notice.title()}</h2>
		<p class="mt-1 text-sm text-ink">{notice.next()}</p>
		{#if status === 'running' && step}
			<p
				class="mt-2.5 inline-flex items-center rounded-full border border-link-line bg-surface px-3 py-0.5 text-xs font-semibold text-link"
			>
				{stepLabels[step]()}
				{stepTotal > 1 ? m.step_part({ part: stepDone + 1, total: stepTotal }) : ''}
			</p>
		{/if}
		{#if retryAt}
			<p class="mt-2 text-xs font-medium text-muted">
				{m.progress_retry_at({ time: timeFormat.format(retryAt) })}
			</p>
		{/if}
	</div>

	{#if provider && model}
		<p class="mt-4 font-mono text-xs wrap-anywhere text-muted">
			{m.progress_model({ provider, model })}
		</p>
	{/if}

	{#if estimate}
		<div class="mt-4 rounded-md border border-line-subtle bg-subtle/60 p-3.5 text-sm">
			{#if estimate.isLarge}
				<p class="font-medium text-attention">
					{m.progress_large({
						files: numberFormat.format(estimate.files),
						lines: numberFormat.format(estimate.lines)
					})}
				</p>
			{/if}
			<p class={[estimate.isLarge && 'mt-1.5', 'text-xs text-muted']}>
				{m.progress_estimate({
					requests: numberFormat.format(estimate.requests),
					tokens: numberFormat.format(estimate.tokens)
				})}
				{m.progress_cost_unknown()}
			</p>
		</div>
	{/if}

	{#if resumeFailed}
		<p
			role="alert"
			class="mt-4 rounded-md border border-accent-line bg-accent-bg px-3.5 py-2.5 text-sm font-medium text-accent"
		>
			{m.progress_resume_failed()}
		</p>
	{/if}
	{#if unfinished && !workerRunning}
		<p
			role="alert"
			class="mt-4 rounded-md border border-attention-line bg-attention-bg px-3.5 py-2.5 text-sm font-medium text-attention"
		>
			{m.worker_stopped()}
		</p>
	{/if}
	{#if problem === 'new-commit' && pullRequest}
		<StartReview {pullRequest} label={m.version_review_newest()} />
	{/if}
	{#if newModel && pullRequest}
		<StartReview {pullRequest} label={m.progress_new_model({ model: newModel.model })} />
	{/if}
	<div class="mt-5 flex flex-wrap gap-2.5 border-t border-line-subtle pt-4">
		{#if canResume}
			<Button variant="primary" onclick={resume}>
				{problem === 'too-large' ? m.progress_continue() : m.progress_try_again()}
			</Button>
		{/if}
		<Button onclick={() => invalidateAll()}>{m.progress_refresh()}</Button>
	</div>
</div>
