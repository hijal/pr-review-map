<script lang="ts">
	import { RISKS, type ReviewResult } from '@pr-review-map/core';
	import { tick } from 'svelte';
	import { page } from '$app/state';
	import Panel from '#lib/components/Panel.svelte';
	import NodeDetails from '#lib/components/review/NodeDetails.svelte';
	import { linePath } from '#lib/map-lines.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { riskLabels } from '#lib/review-labels.ts';
	import { getTourStep, setReviewParams } from '#lib/url-params.ts';

	type Props = {
		reviewId: string;
		review: ReviewResult;
		onselectfile: (path: string) => void;
	};

	let { reviewId, review, onselectfile }: Props = $props();
	const detailsId = $props.id();

	const files = $derived(new Map(review.files.map((file) => [file.path, file])));
	const indexes = $derived(new Map(review.nodes.map((node, index) => [node.id, index])));
	const labels = $derived(new Map(review.nodes.map((node) => [node.id, node.label])));
	const selected = $derived(
		review.nodes.find((node) => node.id === page.url.searchParams.get('node'))
	);
	const highlighted = $derived(selected ? [selected.id] : (getTourStep(review.tour)?.nodes ?? []));
	const connections = $derived(
		review.edges.map((edge) => ({
			...edge,
			text: m.map_connection({
				from: labels.get(edge.from) ?? edge.from,
				label: edge.label,
				to: labels.get(edge.to) ?? edge.to
			})
		}))
	);

	let canvas: HTMLElement;
	let details = $state<HTMLElement>();
	const boxes: HTMLElement[] = $state([]);
	let paths = $state<string[]>([]);

	$effect(() => {
		const observer = new ResizeObserver(() => {
			const canvasRect = canvas.getBoundingClientRect();
			const rects = boxes.map((box) => box.getBoundingClientRect());
			paths = review.edges.map((edge) => {
				const from = indexes.get(edge.from);
				const to = indexes.get(edge.to);
				return from === undefined || to === undefined
					? ''
					: linePath(rects[from], rects[to], canvasRect);
			});
		});
		observer.observe(canvas);
		return () => observer.disconnect();
	});

	async function select(id: string) {
		await setReviewParams(reviewId, { node: id === selected?.id ? '' : id });
		await tick();
		details?.scrollIntoView({ block: 'nearest' });
	}

	function nodeRisk(paths: string[]) {
		return RISKS.find((risk) => paths.some((path) => files.get(path)?.risk === risk));
	}
</script>

<Panel title={m.map_title()}>
	<p class="mb-4 text-sm text-muted">{m.map_help()}</p>

	<div class="overflow-x-auto rounded-md border border-line-subtle bg-subtle/50 p-4">
		<div
			bind:this={canvas}
			class={[
				'relative w-full md:w-fit md:min-w-full',
				review.edges.length > 0 ? 'md:pb-6' : 'md:pb-1'
			]}
		>
			<svg aria-hidden="true" class="absolute inset-0 hidden size-full md:block">
				<defs>
					{#each ['muted', 'accent'] as color (color)}
						<marker
							id="arrow-{color}"
							viewBox="0 0 6 6"
							refX="6"
							refY="3"
							markerWidth="6"
							markerHeight="6"
							orient="auto"
						>
							<path
								d="M 0 0 L 6 3 L 0 6 z"
								class={color === 'accent' ? 'fill-accent' : 'fill-muted'}
							/>
						</marker>
					{/each}
				</defs>
				{#each paths as path, index (index)}
					{const edge = $derived(review.edges[index])}
					{const active = $derived(selected?.id === edge.from || selected?.id === edge.to)}
					<path
						d={path}
						class={['fill-none stroke-[1.5]', active ? 'stroke-accent' : 'stroke-muted']}
						stroke-dasharray={edge.kind === 'test' ? '4 4' : undefined}
						marker-end="url(#arrow-{active ? 'accent' : 'muted'})"
					/>
				{/each}
			</svg>

			<div
				class="grid gap-6 md:auto-cols-[minmax(9rem,1fr)] md:grid-flow-col md:grid-rows-[auto_1fr] md:gap-x-14 md:gap-y-0"
			>
				{#each review.layers as layer (layer.id)}
					<div class="md:row-span-2 md:grid md:grid-rows-subgrid">
						<h3
							class="mb-3 flex items-end border-b border-line pb-2 text-xs font-semibold wrap-anywhere text-muted"
						>
							{layer.label}
						</h3>
						<ul class="relative space-y-3">
							{#each review.nodes.filter((node) => node.layer === layer.id) as node (node.id)}
								{const risk = $derived(nodeRisk(node.files))}
								<li>
									<button
										bind:this={boxes[indexes.get(node.id) ?? 0]}
										aria-expanded={node.id === selected?.id}
										aria-controls={node.id === selected?.id ? detailsId : undefined}
										onclick={() => select(node.id)}
										class={[
											'min-h-11 w-full cursor-pointer rounded-md border bg-surface p-3 text-left shadow-2xs transition-colors motion-reduce:transition-none',
											highlighted.includes(node.id)
												? 'border-accent ring-2 ring-accent/25'
												: 'border-line hover:border-line-strong hover:bg-subtle'
										]}
									>
										<span class="block text-sm font-semibold wrap-anywhere text-ink">
											{node.label}
										</span>
										{#if risk}
											<span
												class={[
													'mt-1.5 inline-block rounded-full border px-2 py-0.5 text-xs font-medium',
													risk === 'high'
														? 'border-accent-line bg-accent-bg text-accent'
														: risk === 'medium'
															? 'border-attention-line bg-attention-bg text-attention'
															: 'border-line bg-subtle text-muted'
												]}
											>
												{riskLabels[risk]()}
											</span>
										{/if}
									</button>
								</li>
							{/each}
						</ul>
					</div>
				{/each}
			</div>
		</div>
	</div>

	{#if selected}
		<div id={detailsId} bind:this={details}>
			<NodeDetails
				node={selected}
				files={selected.files.flatMap((path) => files.get(path) ?? [])}
				findings={review.findings.filter((finding) => selected.files.includes(finding.path))}
				connections={connections
					.filter((edge) => edge.from === selected.id || edge.to === selected.id)
					.map((edge) => edge.text)}
				{onselectfile}
			/>
		</div>
	{/if}

	{#if connections.length > 0}
		<details class="mt-4 rounded-md border border-line bg-subtle/40 px-3.5">
			<summary class="min-h-11 cursor-pointer py-3 text-sm font-medium text-ink">
				{m.map_connections({ count: connections.length })}
			</summary>
			<ul class="space-y-1.5 border-t border-line-subtle py-3 text-sm text-muted">
				{#each connections as connection, index (index)}
					<li class="wrap-anywhere">{connection.text}</li>
				{/each}
			</ul>
		</details>
	{/if}
</Panel>
