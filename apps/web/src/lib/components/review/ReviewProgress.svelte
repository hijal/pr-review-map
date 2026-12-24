<script lang="ts">
	import type { ReviewProblem, ReviewStatus } from '@pr-review-map/core';
	import { invalidateAll } from '$app/navigation';
	import Button from '#lib/components/Button.svelte';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { m } from '#lib/paraglide/messages.js';

	type Props = {
		status: ReviewStatus;
		problem: ReviewProblem | null;
		retryAt: Date | null;
		workerRunning: boolean;
	};
	type Notice = { title: () => string; next: () => string };

	let { status, problem, retryAt, workerRunning }: Props = $props();

	const REFRESH_MS = 3000;
	const timeFormat = new Intl.DateTimeFormat(getLocale(), {
		dateStyle: 'medium',
		timeStyle: 'short'
	});

	const problemNotices: Record<ReviewProblem, Notice> = {
		'no-access': { title: m.problem_no_access, next: m.problem_no_access_next },
		'too-large': { title: m.problem_too_large, next: m.problem_too_large_next },
		'model-busy': { title: m.problem_model_busy, next: m.problem_model_busy_next },
		'limit-reached': { title: m.problem_limit_reached, next: m.problem_limit_reached_next },
		'free-use-ended': { title: m.problem_free_use_ended, next: m.problem_free_use_ended_next },
		'github-limit': { title: m.problem_github_limit, next: m.problem_github_limit_next },
		'ai-not-set-up': { title: m.problem_ai_not_set_up, next: m.problem_ai_not_set_up_next },
		unexpected: { title: m.problem_unexpected, next: m.problem_unexpected_next }
	};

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
</script>

<div role="status" class="mt-8 border-l-4 border-ink pl-4">
	<h2 class="text-lg font-bold">{notice.title()}</h2>
	<p class="mt-1">{notice.next()}</p>
	{#if retryAt}
		<p class="mt-1">{m.progress_retry_at({ time: timeFormat.format(retryAt) })}</p>
	{/if}
</div>
{#if unfinished && !workerRunning}
	<p role="alert" class="mt-4 font-medium">{m.worker_stopped()}</p>
{/if}
<div class="mt-6">
	<Button onclick={() => invalidateAll()}>{m.progress_refresh()}</Button>
</div>
