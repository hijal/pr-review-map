<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import type { ReviewSummary } from '@pr-review-map/db';
	import Button from '#lib/components/Button.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { resolve } from '$app/paths';
	import { githubPullRequestPath } from '#lib/github-link.ts';
	import { decisionLabels } from '#lib/review-labels.ts';
	import type { ReviewResult } from '@pr-review-map/core';
	import Icon from '#lib/components/Icon.svelte';
	import ConfirmModal from '#lib/components/ConfirmModal.svelte';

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
	let reviewToDelete = $state<ReviewSummary>();

	async function remove(review: ReviewSummary) {
		try {
			const response = await fetch(`/api/reviews/${review.id}`, { method: 'DELETE' });
			deleteFailed = !response.ok;
		} catch {
			deleteFailed = true;
			return;
		}
		await invalidateAll();
	}

	function closeModal(isConfirmed: boolean) {
		if (isConfirmed && reviewToDelete) {
			void remove(reviewToDelete);
		}
		reviewToDelete = undefined;
	}

	const statusStyles: Record<
		ReviewSummary['status'],
		{ badge: string; dot: string; icon: string }
	> = {
		waiting: {
			badge: 'border-line bg-subtle text-muted',
			dot: 'bg-muted',
			icon: 'text-muted'
		},
		running: {
			badge: 'border-link-line bg-link-bg text-link',
			dot: 'bg-link animate-pulse-dot',
			icon: 'text-link'
		},
		paused: {
			badge: 'border-attention-line bg-attention-bg text-attention',
			dot: 'bg-attention',
			icon: 'text-attention'
		},
		ready: {
			badge: 'border-success-line bg-success-bg text-success',
			dot: 'bg-success',
			icon: 'text-success'
		},
		failed: {
			badge: 'border-accent-line bg-accent-bg text-accent',
			dot: 'bg-accent',
			icon: 'text-accent'
		}
	};
	const decisionStyles: Record<
		ReviewResult['verdict']['decision'],
		{ badge: string; dot: string; icon: string }
	> = {
		approve: {
			badge: 'border-success-line bg-success-bg text-success',
			dot: 'bg-success',
			icon: 'text-success'
		},
		comment: {
			badge: 'border-attention-line bg-attention-bg text-attention',
			dot: 'bg-attention',
			icon: 'text-attention'
		},
		'request-changes': {
			badge: 'border-accent-line bg-accent-bg text-accent',
			dot: 'bg-accent',
			icon: 'text-accent'
		}
	};
	const numberFormat = new Intl.NumberFormat(getLocale());
</script>

{#if deleteFailed}
	<p
		role="alert"
		class="animate-reveal mb-4 rounded-md border border-accent-line bg-accent-bg px-4 py-3 text-sm font-medium text-accent"
	>
		{m.delete_failed()}
	</p>
{/if}

<ul
	class="divide-y divide-line-subtle overflow-hidden rounded-lg border border-line bg-surface shadow-2xs"
>
	{#each reviews as review (review.id)}
		{const tone = $derived(
			review.status === 'ready' && review.decision
				? decisionStyles[review.decision]
				: statusStyles[review.status]
		)}
		{const badgeLabel = $derived(
			review.status === 'ready' && review.decision
				? decisionLabels[review.decision]()
				: statusLabels[review.status]()
		)}
		{const prPath = $derived(githubPullRequestPath(review))}
		<li
			class="group flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition-colors duration-150 hover:bg-subtle/70 motion-reduce:transition-none"
		>
			<div class="flex min-w-0 flex-1 basis-60 items-start gap-3">
				<Icon name="pull-request" class={['mt-1 size-4 shrink-0', tone.icon]} />
				<div class="min-w-0 flex-1">
					<div class="flex flex-wrap items-center gap-2">
						<h3 class="font-semibold wrap-anywhere">
							<a
								class="text-ink transition-colors duration-150 group-hover:text-link hover:underline motion-reduce:transition-none"
								href={resolve('/reviews/[id]', { id: review.id })}
							>
								{review.title}
							</a>
						</h3>
						<span
							class={[
								'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
								tone.badge
							]}
						>
							<span aria-hidden="true" class={['size-1.5 rounded-full', tone.dot]}></span>
							{badgeLabel}
						</span>
					</div>
					<p
						class="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs wrap-anywhere text-muted"
					>
						{#if prPath}
							<a
								href="https://github.com/{prPath}"
								target="_blank"
								rel="noreferrer"
								class="inline-flex min-h-6 items-center gap-1 rounded border border-line-subtle bg-subtle px-2 py-0.5 font-mono text-muted transition-colors duration-150 hover:border-link-line hover:bg-link-bg/50 hover:text-link hover:underline motion-reduce:transition-none"
							>
								<span>{review.repo} #{review.number}</span>
								<Icon name="external-link" class="size-3 shrink-0" />
							</a>
						{:else}
							<span class="rounded border border-line-subtle bg-subtle px-1.5 py-0.5 font-mono">
								{review.repo}{review.number === null ? '' : ` #${review.number}`}
							</span>
						{/if}
						<span aria-hidden="true">·</span>
						<time datetime={review.createdAt.toISOString()}>
							{dateFormat.format(review.createdAt)}
						</time>
						{#if review.openFindings !== null}
							<span aria-hidden="true">·</span>
							<span
								class={[
									'font-medium tabular-nums',
									review.openFindings > 0 ? 'text-ink' : 'text-muted'
								]}
							>
								{m.file_findings({ count: numberFormat.format(review.openFindings) })}
							</span>
						{/if}
						{#if review.filesRead !== null && review.totalFiles !== null}
							<span aria-hidden="true">·</span>
							<span
								class={[
									'tabular-nums',
									review.totalFiles > 0 && review.filesRead === review.totalFiles
										? 'font-medium text-success'
										: 'text-muted'
								]}
							>
								{m.review_read_progress({
									read: numberFormat.format(review.filesRead),
									total: numberFormat.format(review.totalFiles)
								})}
							</span>
						{/if}
					</p>
				</div>
			</div>
			<Button
				variant="danger"
				aria-label={m.delete_name({ title: review.title })}
				onclick={() => (reviewToDelete = review)}
			>
				<svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" class="size-3.5">
					<path
						d="M11 1.75V3h2.25a.75.75 0 0 1 0 1.5H2.75a.75.75 0 0 1 0-1.5H5V1.75C5 .784 5.784 0 6.75 0h2.5C10.216 0 11 .784 11 1.75ZM4.496 6.675l.66 6.6a.25.25 0 0 0 .249.225h5.19a.25.25 0 0 0 .249-.225l.66-6.6a.75.75 0 0 1 1.492.149l-.66 6.6A1.748 1.748 0 0 1 10.595 15h-5.19a1.75 1.75 0 0 1-1.741-1.575l-.66-6.6a.75.75 0 1 1 1.492-.15ZM6.5 1.75V3h3V1.75a.25.25 0 0 0-.25-.25h-2.5a.25.25 0 0 0-.25.25Z"
					/>
				</svg>
				{m.delete_button()}
			</Button>
		</li>
	{/each}
</ul>

{#if reviewToDelete}
	<ConfirmModal
		title={m.delete_title()}
		text={m.delete_confirm({ title: reviewToDelete.title })}
		confirmLabel={m.delete_button()}
		onclose={closeModal}
	/>
{/if}
