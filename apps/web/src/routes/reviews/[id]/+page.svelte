<script lang="ts">
	import ReviewContent from '#lib/components/review/ReviewContent.svelte';
	import ReviewProgress from '#lib/components/review/ReviewProgress.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import ReviewVersion from '#lib/components/review/ReviewVersion.svelte';
	import type { PageProps } from './$types';
	import { githubPullRequestPath, githubRepoPath } from '#lib/github-link.ts';
	import { resolve } from '$app/paths';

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
							<svg
								aria-hidden="true"
								viewBox="0 0 16 16"
								fill="currentColor"
								class="size-3 shrink-0"
							>
								<path
									d="M3.75 2h3.5a.75.75 0 0 1 0 1.5h-3.5a.25.25 0 0 0-.25.25v8.5c0 .138.112.25.25.25h8.5a.25.25 0 0 0 .25-.25v-3.5a.75.75 0 0 1 1.5 0v3.5A1.75 1.75 0 0 1 12.25 14h-8.5A1.75 1.75 0 0 1 2 12.25v-8.5C2 2.784 2.784 2 3.75 2Zm6.854-1h4.146a.25.25 0 0 1 .25.25v4.146a.25.25 0 0 1-.427.177L13.03 4.03 9.28 7.78a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042l3.75-3.75-1.543-1.543A.25.25 0 0 1 10.604 1Z"
								/>
							</svg>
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
						<svg
							aria-hidden="true"
							viewBox="0 0 16 16"
							fill="currentColor"
							class="size-4 text-muted"
						>
							<path
								d="M1.5 3.25a2.25 2.25 0 1 1 3 2.122v5.256a2.251 2.251 0 1 1-1.5 0V5.372A2.25 2.25 0 0 1 1.5 3.25Zm5.677-.177L9.573.677A.25.25 0 0 1 10 .854V2.5h1A2.5 2.5 0 0 1 13.5 5v5.628a2.251 2.251 0 1 1-1.5 0V5a1 1 0 0 0-1-1h-1v1.646a.25.25 0 0 1-.427.177L7.177 3.427a.25.25 0 0 1 0-.354ZM3.75 2.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm0 9.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm8.25.75a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0Z"
							/>
						</svg>
						<span>{m.open_pr_github()}</span>
						<svg
							aria-hidden="true"
							viewBox="0 0 16 16"
							fill="currentColor"
							class="size-3.5 text-muted"
						>
							<path
								d="M3.75 2h3.5a.75.75 0 0 1 0 1.5h-3.5a.25.25 0 0 0-.25.25v8.5c0 .138.112.25.25.25h8.5a.25.25 0 0 0 .25-.25v-3.5a.75.75 0 0 1 1.5 0v3.5A1.75 1.75 0 0 1 12.25 14h-8.5A1.75 1.75 0 0 1 2 12.25v-8.5C2 2.784 2.784 2 3.75 2Zm6.854-1h4.146a.25.25 0 0 1 .25.25v4.146a.25.25 0 0 1-.427.177L13.03 4.03 9.28 7.78a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042l3.75-3.75-1.543-1.543A.25.25 0 0 1 10.604 1Z"
							/>
						</svg>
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
		workerRunning={data.workerRunning}
	/>
{/if}
