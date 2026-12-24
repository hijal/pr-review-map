<script lang="ts">
	import type { ReviewResult } from '@pr-review-map/core';
	import { m } from '#lib/paraglide/messages.js';
	import { riskLabels, severityLabels } from '#lib/review-labels.ts';

	type Props = {
		node: ReviewResult['nodes'][number];
		files: ReviewResult['files'];
		findings: ReviewResult['findings'];
		connections: string[];
		onselectfile: (path: string) => void;
	};

	let { node, files, findings, connections, onselectfile }: Props = $props();
</script>

<div class="mt-5 rounded-md border border-accent-line bg-subtle/60 p-4 wrap-anywhere">
	<h3 class="text-base font-semibold text-ink">{node.label}</h3>
	<p class="mt-1 text-sm text-ink">{node.summary}</p>

	{#if files.length > 0}
		<h4 class="mt-4 text-xs font-semibold tracking-wider text-muted uppercase">{m.node_files()}</h4>
		<ul class="mt-2 divide-y divide-line-subtle rounded-md border border-line bg-surface">
			{#each files as file (file.path)}
				<li class="px-3.5 py-2.5">
					<button
						class="min-h-11 cursor-pointer text-left font-mono text-sm font-medium wrap-anywhere text-link hover:underline"
						aria-label={m.finding_location({ path: file.path })}
						onclick={() => onselectfile(file.path)}
					>
						{file.path}
					</button>
					<p class="text-sm text-ink">{file.summary}</p>
					<p class="mt-1 text-xs text-muted">
						<span
							class={[
								'font-semibold',
								file.risk === 'high'
									? 'text-accent'
									: file.risk === 'medium'
										? 'text-attention'
										: 'text-muted'
							]}
						>
							{riskLabels[file.risk]()}
						</span>: {file.reason}
					</p>
				</li>
			{/each}
		</ul>
	{/if}

	{#if findings.length > 0}
		<h4 class="mt-4 text-xs font-semibold tracking-wider text-muted uppercase">
			{m.node_findings()}
		</h4>
		<ul class="mt-2 space-y-1.5 text-sm">
			{#each findings as finding (finding.id)}
				<li class="flex flex-wrap items-baseline gap-2">
					<span
						class={[
							'inline-flex rounded-full border px-2 py-0.5 text-xs font-medium',
							finding.severity === 'high'
								? 'border-accent-line bg-accent-bg text-accent'
								: finding.severity === 'medium'
									? 'border-attention-line bg-attention-bg text-attention'
									: 'border-line bg-subtle text-muted'
						]}
					>
						{severityLabels[finding.severity]()}
					</span>
					<span class="text-ink">{finding.title}</span>
				</li>
			{/each}
		</ul>
	{/if}

	{#if connections.length > 0}
		<h4 class="mt-4 text-xs font-semibold tracking-wider text-muted uppercase">
			{m.node_connections()}
		</h4>
		<ul class="mt-1.5 list-disc space-y-1 pl-5 text-sm text-muted">
			{#each connections as connection, index (index)}
				<li>{connection}</li>
			{/each}
		</ul>
	{/if}
</div>
