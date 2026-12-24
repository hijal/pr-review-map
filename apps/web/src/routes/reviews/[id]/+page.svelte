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

<p class="text-sm wrap-anywhere text-muted">
	{data.repo}{data.number === null ? '' : ` #${data.number}`}
</p>
<h1 class="text-2xl font-bold wrap-anywhere">{data.title}</h1>

{#if data.result}
	{#if pullRequest}
		<ReviewVersion reviewId={params.id} reviewedAt={data.result.reviewedAt} {pullRequest} />
	{/if}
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
