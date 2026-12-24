<script lang="ts">
	import type {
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
	const costFormat = new Intl.NumberFormat(getLocale(), { minimumFractionDigits: 2 });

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

	async function resume() {
		try {
			const response = await fetch(`/api/reviews/${reviewId}/resume`, { method: 'POST' });
			resumeFailed = !response.ok;
		} catch {
			resumeFailed = true;
		}
		await invalidateAll();
	}
</script>

<div role="status" class="mt-8 border-l-4 border-ink pl-4">
	<h2 class="text-lg font-bold">{notice.title()}</h2>
	<p class="mt-1">{notice.next()}</p>
	{#if status === 'running' && step}
		<p class="mt-1 font-medium">
			{stepLabels[step]()}
			{stepTotal > 1 ? m.step_part({ part: stepDone + 1, total: stepTotal }) : ''}
		</p>
	{/if}
	{#if retryAt}
		<p class="mt-1">{m.progress_retry_at({ time: timeFormat.format(retryAt) })}</p>
	{/if}
</div>
{#if provider && model}
	<p class="mt-4 text-sm wrap-anywhere text-muted">{m.progress_model({ provider, model })}</p>
{/if}
{#if estimate}
	{#if estimate.isLarge}
		<p class="mt-4">
			{m.progress_large({
				files: numberFormat.format(estimate.files),
				lines: numberFormat.format(estimate.lines)
			})}
		</p>
	{/if}
	<p class="mt-2 text-sm">
		{m.progress_estimate({
			requests: numberFormat.format(estimate.requests),
			tokens: numberFormat.format(estimate.tokens)
		})}
		{estimate.cost === null
			? m.progress_cost_unknown()
			: m.progress_cost({ cost: costFormat.format(estimate.cost) })}
	</p>
{/if}
{#if resumeFailed}
	<p role="alert" class="mt-4 font-medium">{m.progress_resume_failed()}</p>
{/if}
{#if unfinished && !workerRunning}
	<p role="alert" class="mt-4 font-medium">{m.worker_stopped()}</p>
{/if}
{#if problem === 'new-commit' && pullRequest}
	<StartReview {pullRequest} label={m.version_review_newest()} />
{/if}
<div class="mt-6 flex flex-wrap gap-3">
	{#if canResume}
		<Button onclick={resume}>
			{problem === 'too-large' ? m.progress_continue() : m.progress_try_again()}
		</Button>
	{/if}
	<Button onclick={() => invalidateAll()}>{m.progress_refresh()}</Button>
</div>
