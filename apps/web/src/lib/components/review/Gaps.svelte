<script lang="ts">
	import type { ReviewResult } from '@pr-review-map/core';
	import Panel from '#lib/components/Panel.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';

	type GapItem =
		| { kind: 'file-note'; path: string; note: string }
		| { kind: 'file-list'; label: string; paths: string[] }
		| { kind: 'text'; text: string };

	const FILE_PATH = /^[^\s:,]+\/[^\s:,]+$|^[^\s:,]+\.[a-z0-9]{1,10}$/i;
	const COLLAPSE_AFTER = 6;

	let { gaps }: Pick<ReviewResult, 'gaps'> = $props();

	const numberFormat = new Intl.NumberFormat(getLocale());

	const groups = $derived(
		[
			{ title: m.gaps_in_pr(), items: gaps.inPr.map(parseGap), isPrGap: true },
			{ title: m.gaps_in_review(), items: gaps.inReview.map(parseGap), isPrGap: false }
		].filter((group) => group.items.length > 0)
	);

	function parseGap(text: string): GapItem {
		const split = text.indexOf(': ');
		if (split === -1) {
			return { kind: 'text', text };
		}
		const head = text.slice(0, split).trim();
		const tail = text.slice(split + 2).trim();
		if (FILE_PATH.test(head) && tail.length > 0) {
			return { kind: 'file-note', path: head, note: tail };
		}
		const parts = tail.split(/,\s+/).filter(Boolean);
		if (parts.length > 0 && parts.every((part) => FILE_PATH.test(part))) {
			return { kind: 'file-list', label: head, paths: parts };
		}
		return { kind: 'text', text };
	}
</script>

<Panel title={m.gaps_title()}>
	{#if groups.length === 0}
		<p class="text-sm text-muted">{m.gaps_none()}</p>
	{:else}
		<div class="space-y-5">
			{#each groups as group (group.title)}
				<div>
					<div class="mb-2.5 flex items-center gap-2">
						<h3 class="text-sm font-semibold text-ink">{group.title}</h3>
						<span
							class={[
								'inline-flex rounded-full border px-2 py-0.5 text-xs font-medium',
								group.isPrGap
									? 'border-attention-line bg-attention-bg text-attention'
									: 'border-line bg-subtle text-muted'
							]}
						>
							{numberFormat.format(group.items.length)}
						</span>
					</div>

					<ul
						class="divide-y divide-line-subtle overflow-hidden rounded-md border border-line bg-surface"
					>
						{#each group.items as item, index (index)}
							<li>
								{#if item.kind === 'file-note'}
									<div
										class="flex flex-col gap-1 px-4 py-3 text-sm sm:flex-row sm:items-baseline sm:gap-2.5"
									>
										<code
											class="w-fit max-w-full shrink-0 rounded border border-line bg-subtle px-2 py-0.5 font-mono text-xs font-medium wrap-anywhere text-ink"
										>
											{item.path}
										</code>
										<span class="leading-relaxed wrap-anywhere text-muted">{item.note}</span>
									</div>
								{:else if item.kind === 'file-list' && item.paths.length > COLLAPSE_AFTER}
									<details class="group">
										<summary
											class="flex min-h-11 cursor-pointer list-none flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-subtle/60 motion-reduce:transition-none [&::-webkit-details-marker]:hidden"
										>
											<span class="flex min-w-0 flex-1 items-center gap-2 wrap-anywhere">
												<svg
													viewBox="0 0 16 16"
													aria-hidden="true"
													class="size-4 shrink-0 fill-current text-muted transition-transform group-open:rotate-90 motion-reduce:transition-none"
												>
													<path
														d="M6.22 3.22a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042L9.94 8 6.22 4.28a.75.75 0 0 1 0-1.06Z"
													/>
												</svg>
												<span>{item.label}</span>
											</span>
											<span
												class="inline-flex shrink-0 rounded-full border border-line bg-subtle px-2.5 py-0.5 font-mono text-xs font-medium text-muted"
											>
												{numberFormat.format(item.paths.length)}
											</span>
										</summary>
										<ul
											class="grid gap-1.5 border-t border-line-subtle bg-subtle/40 px-4 py-3 sm:grid-cols-2"
										>
											{#each item.paths as path, pathIndex (pathIndex)}
												<li
													class="rounded border border-line bg-surface px-2.5 py-1.5 font-mono text-xs wrap-anywhere text-ink"
												>
													{path}
												</li>
											{/each}
										</ul>
									</details>
								{:else if item.kind === 'file-list'}
									<div class="px-4 py-3">
										<div class="flex flex-wrap items-center justify-between gap-2">
											<p class="text-sm font-medium wrap-anywhere text-ink">{item.label}</p>
											<span
												class="inline-flex shrink-0 rounded-full border border-line bg-subtle px-2.5 py-0.5 font-mono text-xs font-medium text-muted"
											>
												{numberFormat.format(item.paths.length)}
											</span>
										</div>
										<ul class="mt-2.5 grid gap-1.5 sm:grid-cols-2">
											{#each item.paths as path, pathIndex (pathIndex)}
												<li
													class="rounded border border-line bg-subtle/50 px-2.5 py-1.5 font-mono text-xs wrap-anywhere text-ink"
												>
													{path}
												</li>
											{/each}
										</ul>
									</div>
								{:else}
									<p class="px-4 py-3 text-sm leading-relaxed wrap-anywhere text-ink">
										{item.text}
									</p>
								{/if}
							</li>
						{/each}
					</ul>
				</div>
			{/each}
		</div>
	{/if}
</Panel>
