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

<div class="mt-6 border-l-4 border-accent pl-4 wrap-anywhere">
	<h3 class="font-bold">{node.label}</h3>
	<p class="mt-1">{node.summary}</p>

	{#if files.length > 0}
		<h4 class="mt-4 font-medium">{m.node_files()}</h4>
		<ul>
			{#each files as file (file.path)}
				<li class="mb-2">
					<button
						class="min-h-11 cursor-pointer text-left font-mono text-sm wrap-anywhere underline"
						aria-label={m.finding_location({ path: file.path })}
						onclick={() => onselectfile(file.path)}
					>
						{file.path}
					</button>
					<p>{file.summary}</p>
					<p class="text-sm">
						<span class={file.risk === 'high' ? 'font-medium text-accent' : undefined}>
							{riskLabels[file.risk]()}
						</span>: {file.reason}
					</p>
				</li>
			{/each}
		</ul>
	{/if}

	{#if findings.length > 0}
		<h4 class="mt-4 font-medium">{m.node_findings()}</h4>
		<ul class="mt-1 space-y-1">
			{#each findings as finding (finding.id)}
				<li>{severityLabels[finding.severity]()}: {finding.title}</li>
			{/each}
		</ul>
	{/if}

	{#if connections.length > 0}
		<h4 class="mt-4 font-medium">{m.node_connections()}</h4>
		<ul class="mt-1 space-y-1">
			{#each connections as connection, index (index)}
				<li>{connection}</li>
			{/each}
		</ul>
	{/if}
</div>
