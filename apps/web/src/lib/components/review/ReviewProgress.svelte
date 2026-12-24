<script lang="ts">
	import type { ReviewProblem, ReviewStatus } from '@pr-review-map/core';
	import { invalidateAll } from '$app/navigation';
	import Button from '#lib/components/Button.svelte';
	import { m } from '#lib/paraglide/messages.js';

	type Props = { status: ReviewStatus; problem: ReviewProblem | null };
	type Notice = { title: () => string; next: () => string };

	let { status, problem }: Props = $props();

	const problemNotices: Record<ReviewProblem, Notice> = {
		'no-access': { title: m.problem_no_access, next: m.problem_no_access_next },
		'too-large': { title: m.problem_too_large, next: m.problem_too_large_next },
		'model-busy': { title: m.problem_model_busy, next: m.problem_model_busy_next },
		'limit-reached': { title: m.problem_limit_reached, next: m.problem_limit_reached_next },
		'free-use-ended': { title: m.problem_free_use_ended, next: m.problem_free_use_ended_next },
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
</script>

<div role="status" class="mt-8 border-l-4 border-ink pl-4">
	<h2 class="text-lg font-bold">{notice.title()}</h2>
	<p class="mt-1">{notice.next()}</p>
</div>
<div class="mt-6">
	<Button onclick={() => invalidateAll()}>{m.progress_refresh()}</Button>
</div>
