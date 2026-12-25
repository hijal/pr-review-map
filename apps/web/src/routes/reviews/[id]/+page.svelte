<script lang="ts">
	import ReviewContent from '#lib/components/review/ReviewContent.svelte';
	import ReviewProgress from '#lib/components/review/ReviewProgress.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import ReviewVersion from '#lib/components/review/ReviewVersion.svelte';
	import type { PageProps } from './$types';
	import { githubPullRequestPath, githubRepoPath } from '#lib/github-link.ts';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';

	let { data, params }: PageProps = $props();

	const repoPath = $derived(githubRepoPath(data));
	const prPath = $derived(githubPullRequestPath(data));
	const pullRequest = $derived(prPath ? `https://github.com/${prPath}` : undefined);
</script>

<svelte:head>
	<title>{data.title} · {m.app_name()}</title>
</svelte:head>

<div class="border-b border-line pb-5">
	<div class="flex flex-wrap items-start justify-between gap-4">
		<div class="min-w-0 flex-1 basis-60">
			<div class="flex flex-wrap items-center gap-1.5 font-mono text-sm wrap-anywhere text-muted">
				{#if repoPath}
					<a
						href="https://github.com/{repoPath}"
						target="_blank"
						rel="noreferrer"
						class="inline-flex min-h-7 items-center rounded px-1 text-muted transition-colors duration-150 hover:text-link hover:underline motion-reduce:transition-none"
					>
						{data.repo}
					</a>
				{:else}
					<span>{data.repo}</span>
				{/if}
				{#if data.number !== null}
					{#if prPath}
						<a
							href="https://github.com/{prPath}"
							target="_blank"
							rel="noreferrer"
							class="inline-flex min-h-7 items-center gap-1 rounded-full border border-line bg-subtle px-2.5 py-0.5 text-xs font-medium text-ink transition-colors duration-150 hover:border-link-line hover:bg-link-bg/50 hover:text-link hover:underline motion-reduce:transition-none"
						>
							<span>#{data.number}</span>
							<Icon name="external-link" class="size-3 shrink-0" />
						</a>
					{:else}
						<span
							class="rounded-full border border-line bg-subtle px-2 py-0.5 text-xs font-medium text-ink"
						>
							#{data.number}
						</span>
					{/if}
				{/if}
			</div>
			<h1 class="mt-2 text-2xl font-semibold tracking-tight wrap-anywhere text-ink">
				{data.title}
			</h1>
		</div>

		{#if data.result || prPath}
			<div class="flex flex-wrap items-center gap-2">
				{#if data.result}
					<a
						href={resolve('/api/reviews/[id]/export', { id: params.id })}
						download
						class="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-md border border-line bg-control px-3.5 text-sm font-medium text-ink shadow-2xs transition-[background-color,border-color,color,transform] duration-150 hover:border-line-strong hover:bg-control-hover active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100"
					>
						<svg
							aria-hidden="true"
							viewBox="0 0 16 16"
							fill="currentColor"
							class="size-4 text-muted"
						>
							<path
								d="M2.75 14A1.75 1.75 0 0 1 1 12.25v-2.5a.75.75 0 0 1 1.5 0v2.5c0 .138.112.25.25.25h10.5a.25.25 0 0 0 .25-.25v-2.5a.75.75 0 0 1 1.5 0v2.5A1.75 1.75 0 0 1 13.25 14Zm2.03-6.28 2.47 2.47V2.5a.75.75 0 0 1 1.5 0v7.69l2.47-2.47a.749.749 0 1 1 1.06 1.06l-3.75 3.75a.749.749 0 0 1-1.06 0L3.72 8.78a.749.749 0 1 1 1.06-1.06Z"
							/>
						</svg>
						<span>{m.export_json()}</span>
					</a>
				{/if}
				{#if prPath}
					<a
						href="https://github.com/{prPath}"
						target="_blank"
						rel="noreferrer"
						class="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-md border border-line bg-control px-3.5 text-sm font-medium text-ink shadow-2xs transition-[background-color,border-color,color,transform] duration-150 hover:border-line-strong hover:bg-control-hover active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100"
					>
						<Icon name="pull-request" class="size-4 text-muted" />
						<span>{m.open_pr_github()}</span>
						<Icon name="external-link" class="size-3.5 text-muted" />
					</a>
				{/if}
			</div>
		{/if}
	</div>
	{#if data.result && pullRequest}
		<ReviewVersion reviewId={params.id} reviewedAt={data.result.reviewedAt} {pullRequest} />
	{/if}
</div>

{#if data.result}
	{#key params.id}
		<ReviewContent reviewId={params.id} review={data.result} code={data.code} state={data.state} />
	{/key}
{:else}
	<ReviewProgress
		reviewId={params.id}
		{pullRequest}
		status={data.status}
		step={data.step}
		stepDone={data.stepDone}
		stepTotal={data.stepTotal}
		problem={data.error}
		retryAt={data.retryAt}
		estimate={data.estimate}
		provider={data.provider}
		model={data.model}
		activeModel={data.activeModel}
		workerRunning={data.workerRunning}
	/>
{/if}
