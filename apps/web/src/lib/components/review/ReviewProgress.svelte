<script lang="ts">
	import type { ReviewEstimate, ReviewProblem, ReviewStatus } from '@pr-review-map/core';
	import { invalidateAll } from '$app/navigation';
	import Button from '#lib/components/Button.svelte';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { m } from '#lib/paraglide/messages.js';
	import { problemNotices, type Notice } from '#lib/problem-notices.ts';

	type Props = {
		reviewId: string;
		status: ReviewStatus;
		problem: ReviewProblem | null;
		retryAt: Date | null;
		estimate: ReviewEstimate | null;
		provider: string | null;
		model: string | null;
		workerRunning: boolean;
	};

	let { reviewId, status, problem, retryAt, estimate, provider, model, workerRunning }: Props =
		$props();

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

	const unfinished = $derived(status === 'waiting' || status === 'running' || retryAt !== null);

	$effect(() => {
		if (!unfinished) {
			return;
		}
		const timer = setInterval(() => void invalidateAll(), REFRESH_MS);
		return () => clearInterval(timer);
	});

	const canResume = $derived(!unfinished && provider !== null);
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
<div class="mt-6 flex flex-wrap gap-3">
	{#if canResume}
		<Button onclick={resume}>
			{problem === 'too-large' ? m.progress_continue() : m.progress_try_again()}
		</Button>
	{/if}
	<Button onclick={() => invalidateAll()}>{m.progress_refresh()}</Button>
</div>
