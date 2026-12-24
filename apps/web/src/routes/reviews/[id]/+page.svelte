<script lang="ts">
	import ReviewContent from '#lib/components/review/ReviewContent.svelte';
	import ReviewProgress from '#lib/components/review/ReviewProgress.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data, params }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.title} · {m.app_name()}</title>
</svelte:head>

<p class="text-sm wrap-anywhere text-muted">
	{data.repo}{data.number === null ? '' : ` #${data.number}`}
</p>
<h1 class="text-2xl font-bold wrap-anywhere">{data.title}</h1>

{#if data.result}
	<ReviewContent reviewId={params.id} review={data.result} state={data.state} />
{:else}
	<ReviewProgress
		reviewId={params.id}
		status={data.status}
		problem={data.error}
		retryAt={data.retryAt}
		estimate={data.estimate}
		provider={data.provider}
		model={data.model}
		workerRunning={data.workerRunning}
	/>
{/if}
