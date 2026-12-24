<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import type { ReviewSummary } from '@pr-review-map/db';
	import Button from '#lib/components/Button.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { resolve } from '$app/paths';

	let { reviews }: { reviews: ReviewSummary[] } = $props();

	const statusLabels: Record<ReviewSummary['status'], () => string> = {
		waiting: m.status_waiting,
		running: m.status_running,
		paused: m.status_paused,
		ready: m.status_ready,
		failed: m.status_failed
	};
	const dateFormat = new Intl.DateTimeFormat(getLocale(), {
		dateStyle: 'medium',
		timeStyle: 'short'
	});

	let deleteFailed = $state(false);

	async function remove(review: ReviewSummary) {
		if (!confirm(m.delete_confirm({ title: review.title }))) {
			return;
		}
		const response = await fetch(`/api/reviews/${review.id}`, { method: 'DELETE' });
		deleteFailed = !response.ok;
		await invalidateAll();
	}
</script>

{#if deleteFailed}
	<p role="alert" class="mb-4 font-medium">{m.delete_failed()}</p>
{/if}

<ul class="divide-y divide-line border-y border-line">
	{#each reviews as review (review.id)}
		<li class="flex flex-wrap items-center justify-between gap-3 py-4">
			<div class="min-w-0 flex-1 basis-60">
				<h3 class="font-medium wrap-anywhere">
					<a class="underline" href={resolve('/reviews/[id]', { id: review.id })}>{review.title}</a>
				</h3>
				<p class="text-sm wrap-anywhere text-muted">
					{review.repo}{review.number === null ? '' : ` #${review.number}`} ·
					{statusLabels[review.status]()} ·
					<time datetime={review.createdAt.toISOString()}>
						{dateFormat.format(review.createdAt)}
					</time>
				</p>
			</div>
			<Button aria-label={m.delete_name({ title: review.title })} onclick={() => remove(review)}>
				{m.delete_button()}
			</Button>
		</li>
	{/each}
</ul>
