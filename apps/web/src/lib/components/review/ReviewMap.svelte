<script lang="ts">
	import { RISKS, type ReviewResult } from '@pr-review-map/core';
	import { tick } from 'svelte';
	import { page } from '$app/state';
	import Panel from '#lib/components/Panel.svelte';
	import NodeDetails from '#lib/components/review/NodeDetails.svelte';
	import { isLongLine, linePath } from '#lib/map-lines.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { riskLabels, typeLabels } from '#lib/review-labels.ts';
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
	const tourStep = $derived(selected ? undefined : getTourStep(review.tour));
	const tourVisited = $derived.by(() => {
		if (!tourStep) {
			return new Set<string>();
		}
		const index = review.tour.indexOf(tourStep);
		return new Set(review.tour.slice(0, index + 1).flatMap((step) => step.nodes));
	});
	const highlighted = $derived(selected ? [selected.id] : (tourStep?.nodes ?? []));
	const hasHighlight = $derived(highlighted.length > 0);

	function isEdgeActive(edge: Pick<ReviewResult['edges'][number], 'from' | 'to'>) {
		if (selected) {
			return selected.id === edge.from || selected.id === edge.to;
		}
		if (!tourStep) {
			return false;
		}
		return (
			tourVisited.has(edge.from) &&
			tourVisited.has(edge.to) &&
			(tourStep.nodes.includes(edge.from) || tourStep.nodes.includes(edge.to))
		);
	}
	const connections = $derived(
		review.edges.map((edge) => ({
			...edge,
			fromLabel: labels.get(edge.from) ?? edge.from,
			toLabel: labels.get(edge.to) ?? edge.to
		}))
	);

	let canvas: HTMLElement;
	let details = $state<HTMLElement>();
	const boxes: HTMLElement[] = $state([]);
	let paths = $state<string[]>([]);

	$effect(() => {
		const edges = review.edges;
		const nodeIndexes = indexes;
		const update = () => {
			const canvasRect = canvas.getBoundingClientRect();
			const rects = boxes.map((box) => box.getBoundingClientRect());
			let longLane = 0;
			paths = edges.map((edge) => {
				const from = nodeIndexes.get(edge.from);
				const to = nodeIndexes.get(edge.to);
				if (from === undefined || to === undefined || !rects[from] || !rects[to]) {
					return '';
				}
				const laneOffset = isLongLine(rects[from], rects[to]) ? Math.min(longLane++, 5) * 6 : 0;
				return linePath(rects[from], rects[to], canvasRect, laneOffset);
			});
		};
		update();
		const observer = new ResizeObserver(update);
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

	<div class="overflow-x-auto rounded-md border border-line-subtle bg-subtle/50 p-3">
		<div
			bind:this={canvas}
			class={[
				'relative w-full md:w-fit md:min-w-full',
				review.edges.length > 3 ? 'md:pb-12' : review.edges.length > 0 ? 'md:pb-6' : 'md:pb-1'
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
				{#each [false, true] as isActivePass (isActivePass)}
					{#each paths as path, index (index)}
						{const edge = $derived(review.edges[index])}
						{const active = $derived(isEdgeActive(edge))}
						{#if active === isActivePass}
							<path
								d={path}
								stroke-linecap="round"
								stroke-linejoin="round"
								class={[
									'fill-none stroke-[1.5] transition-[stroke,opacity] duration-200 ease-out motion-reduce:transition-none',
									active
										? 'stroke-accent opacity-100'
										: hasHighlight
											? 'stroke-muted opacity-25'
											: 'stroke-muted opacity-75'
								]}
								stroke-dasharray={edge.kind === 'test' ? '4 4' : undefined}
								marker-end="url(#arrow-{active ? 'accent' : 'muted'})"
							/>
						{/if}
					{/each}
				{/each}
			</svg>

			<div
				class="grid gap-6 md:auto-cols-[minmax(6.5rem,1fr)] md:grid-flow-col md:grid-rows-[auto_1fr] md:gap-x-14 md:gap-y-0"
			>
				{#each review.layers as layer (layer.id)}
					<div class="md:row-span-2 md:grid md:grid-rows-subgrid">
						<div class="mb-3 flex items-end border-b border-line pb-2">
							<h3
								title={layer.label}
								class="line-clamp-2 text-xs font-semibold wrap-anywhere text-muted"
							>
								{layer.label}
							</h3>
						</div>
						<ul class="relative space-y-4">
							{#each review.nodes.filter((node) => node.layer === layer.id) as node (node.id)}
								{const risk = $derived(nodeRisk(node.files))}
								{const isHighlighted = $derived(highlighted.includes(node.id))}
								{const isDimmed = $derived(hasHighlight && !isHighlighted)}
								<li>
									<button
										bind:this={boxes[indexes.get(node.id) ?? 0]}
										aria-expanded={node.id === selected?.id}
										aria-controls={node.id === selected?.id ? detailsId : undefined}
										onclick={() => select(node.id)}
										class={[
											'min-h-11 w-full cursor-pointer rounded-md border p-2.5 text-left transition-colors duration-200 ease-out motion-reduce:transition-none',
											isHighlighted
												? 'border-accent bg-surface shadow-sm ring-1 ring-accent ring-inset'
												: isDimmed
													? 'border-line-subtle bg-subtle shadow-none hover:border-line-strong hover:bg-surface'
													: 'border-line bg-surface shadow-2xs hover:border-line-strong hover:bg-subtle'
										]}
									>
										<span
											class={[
												'block leading-snug font-semibold wrap-anywhere transition-colors duration-200 motion-reduce:transition-none',
												review.layers.length >= 5 ? 'text-xs' : 'text-sm',
												isDimmed ? 'text-muted' : 'text-ink'
											]}
										>
											{node.label}
										</span>
										{#if risk}
											<span
												class={[
													'mt-1.5 inline-block rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-colors duration-200 motion-reduce:transition-none',
													isDimmed
														? 'border-line-subtle bg-surface text-muted'
														: risk === 'high'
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
				connections={connections.filter(
					(edge) => edge.from === selected.id || edge.to === selected.id
				)}
				{onselectfile}
			/>
		</div>
	{/if}

	{#if connections.length > 0}
		<details class="group mt-4 overflow-hidden rounded-md border border-line bg-surface">
			<summary
				class="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 bg-subtle/50 px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-subtle motion-reduce:transition-none [&::-webkit-details-marker]:hidden"
			>
				<span class="flex items-center gap-2">
					<svg
						viewBox="0 0 16 16"
						aria-hidden="true"
						class="size-4 shrink-0 fill-current text-muted transition-transform group-open:rotate-90 motion-reduce:transition-none"
					>
						<path
							d="M6.22 3.22a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042L9.94 8 6.22 4.28a.75.75 0 0 1 0-1.06Z"
						/>
					</svg>
					<span>{m.map_connections({ count: connections.length })}</span>
				</span>
			</summary>
			<ul class="animate-reveal divide-y divide-line-subtle border-t border-line-subtle">
				{#each connections as connection, index (index)}
					{const isActive = $derived(isEdgeActive(connection))}
					<li
						class={[
							'px-4 py-3 transition-colors duration-150 hover:bg-subtle/60 motion-reduce:transition-none',
							isActive && 'bg-subtle/50'
						]}
					>
						<div class="flex flex-wrap items-center gap-2">
							<span
								class={[
									'inline-flex rounded-md border px-2 py-0.5 text-xs font-semibold wrap-anywhere',
									highlighted.includes(connection.from)
										? 'border-accent-line bg-accent-bg text-accent'
										: 'border-line bg-subtle text-ink'
								]}
							>
								{connection.fromLabel}
							</span>
							<svg
								viewBox="0 0 40 12"
								aria-hidden="true"
								class={['h-3 w-10 shrink-0', isActive ? 'text-accent' : 'text-muted']}
							>
								{#if connection.kind === 'test'}
									<path
										d="M 2 6 H 33"
										class="animate-flow-dash fill-none stroke-current stroke-[1.5]"
										stroke-dasharray="3 3"
									/>
								{:else}
									<path d="M 2 6 H 33" class="fill-none stroke-current stroke-[1.5] opacity-45" />
									<circle cx="0" cy="6" r="2.2" class="animate-flow-dot fill-current" />
								{/if}
								<path d="M 31 2.5 L 38 6 L 31 9.5 Z" class="fill-current" />
							</svg>
							<span class="sr-only">→</span>
							<span
								class={[
									'inline-flex rounded-md border px-2 py-0.5 text-xs font-semibold wrap-anywhere',
									highlighted.includes(connection.to)
										? 'border-accent-line bg-accent-bg text-accent'
										: 'border-line bg-subtle text-ink'
								]}
							>
								{connection.toLabel}
							</span>
							{#if connection.kind === 'test'}
								<span
									class="inline-flex rounded-full border border-line bg-surface px-2 py-0.5 text-xs font-medium text-muted"
								>
									{typeLabels.tests()}
								</span>
							{/if}
						</div>
						{#if connection.label}
							<p class="mt-1.5 text-xs leading-relaxed wrap-anywhere text-muted">
								{connection.label}
							</p>
						{/if}
					</li>
				{/each}
			</ul>
		</details>
	{/if}
</Panel>
