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
	const statusStyles: Record<ReviewSummary['status'], string> = {
		waiting: 'border-line bg-subtle text-muted',
		running: 'border-link-line bg-link-bg text-link',
		paused: 'border-attention-line bg-attention-bg text-attention',
		ready: 'border-success-line bg-success-bg text-success',
		failed: 'border-accent-line bg-accent-bg text-accent'
	};
</script>

{#if deleteFailed}
	<p
		role="alert"
		class="mb-4 rounded-md border border-accent-line bg-accent-bg px-4 py-3 text-sm font-medium text-accent"
	>
		{m.delete_failed()}
	</p>
{/if}

<ul class="divide-y divide-line-subtle overflow-hidden rounded-lg border border-line bg-surface">
	{#each reviews as review (review.id)}
		<li
			class="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-subtle/60 motion-reduce:transition-none"
		>
			<div class="min-w-0 flex-1 basis-60">
				<div class="flex flex-wrap items-center gap-2">
					<h3 class="font-semibold wrap-anywhere">
						<a
							class="text-ink hover:text-link hover:underline"
							href={resolve('/reviews/[id]', { id: review.id })}
						>
							{review.title}
						</a>
					</h3>
					<span
						class={[
							'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
							statusStyles[review.status]
						]}
					>
						{statusLabels[review.status]()}
					</span>
				</div>
				<p class="mt-1 text-xs wrap-anywhere text-muted">
					<span class="font-mono">
						{review.repo}{review.number === null ? '' : ` #${review.number}`}
					</span>
					·
					<time datetime={review.createdAt.toISOString()}>
						{dateFormat.format(review.createdAt)}
					</time>
				</p>
			</div>
			<Button
				variant="danger"
				aria-label={m.delete_name({ title: review.title })}
				onclick={() => remove(review)}
			>
				{m.delete_button()}
			</Button>
		</li>
	{/each}
</ul>
