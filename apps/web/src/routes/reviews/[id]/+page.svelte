<script lang="ts">
	import ReviewContent from '#lib/components/review/ReviewContent.svelte';
	import ReviewProgress from '#lib/components/review/ReviewProgress.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import ReviewVersion from '#lib/components/review/ReviewVersion.svelte';
	import type { PageProps } from './$types';

	let { data, params }: PageProps = $props();

	const pullRequest = $derived(
		data.number === null || data.source === 'example'
			? undefined
			: `https://github.com/${data.repo}/pull/${data.number}`
	);
</script>

<svelte:head>
	<title>{data.title} · {m.app_name()}</title>
</svelte:head>

<div class="border-b border-line pb-5">
	<p class="flex flex-wrap items-center gap-1.5 font-mono text-sm wrap-anywhere text-muted">
		<span>{data.repo}</span>
		{#if data.number !== null}
			<span
				class="rounded-full border border-line bg-subtle px-2 py-0.5 text-xs font-medium text-ink"
			>
				#{data.number}
			</span>
		{/if}
	</p>
	<h1 class="mt-2 text-2xl font-semibold tracking-tight wrap-anywhere text-ink">{data.title}</h1>
	{#if data.result && pullRequest}
		<ReviewVersion reviewId={params.id} reviewedAt={data.result.reviewedAt} {pullRequest} />
	{/if}
</div>

{#if data.result}
	<ReviewContent reviewId={params.id} review={data.result} code={data.code} state={data.state} />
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
