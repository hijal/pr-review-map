<script lang="ts">
	import type { ReviewResult } from '@pr-review-map/core';
	import { m } from '#lib/paraglide/messages.js';
	import { riskLabels, severityLabels, typeLabels } from '#lib/review-labels.ts';

	type Connection = {
		from: string;
		to: string;
		fromLabel: string;
		toLabel: string;
		label: string;
		kind: ReviewResult['edges'][number]['kind'];
	};

	type Props = {
		node: ReviewResult['nodes'][number];
		files: ReviewResult['files'];
		findings: ReviewResult['findings'];
		connections: Connection[];
		onselectfile: (path: string) => void;
	};

	let { node, files, findings, connections, onselectfile }: Props = $props();
</script>

<div
	class="animate-reveal mt-5 overflow-hidden rounded-lg border border-l-4 border-line border-l-accent bg-surface wrap-anywhere shadow-2xs"
>
	<div class="border-b border-line bg-subtle px-4 py-3">
		<h3 class="text-sm font-semibold text-ink">{node.label}</h3>
		<p class="mt-1 text-sm text-muted">{node.summary}</p>
	</div>

	<div class="space-y-4 p-4">
		{#if files.length > 0}
			<div>
				<h4 class="text-xs font-semibold tracking-wide text-muted uppercase">{m.node_files()}</h4>
				<ul class="mt-2 divide-y divide-line-subtle rounded-md border border-line bg-surface">
					{#each files as file (file.path)}
						<li class="px-3.5 py-2">
							<button
								class="inline-flex min-h-11 cursor-pointer items-center text-left font-mono text-sm font-medium wrap-anywhere text-link hover:underline"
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
			</div>
		{/if}

		{#if findings.length > 0}
			<div>
				<h4 class="text-xs font-semibold tracking-wide text-muted uppercase">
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
			</div>
		{/if}

		{#if connections.length > 0}
			<div>
				<h4 class="text-xs font-semibold tracking-wide text-muted uppercase">
					{m.node_connections()}
				</h4>
				<ul class="mt-2 divide-y divide-line-subtle rounded-md border border-line bg-surface">
					{#each connections as connection, index (index)}
						<li class="px-3.5 py-2.5">
							<div class="flex flex-wrap items-center gap-2">
								<span
									class={[
										'inline-flex rounded-md border px-2 py-0.5 text-xs font-semibold wrap-anywhere',
										node.id === connection.from
											? 'border-accent-line bg-accent-bg text-accent'
											: 'border-line bg-subtle text-ink'
									]}
								>
									{connection.fromLabel}
								</span>
								<svg viewBox="0 0 40 12" aria-hidden="true" class="h-3 w-10 shrink-0 text-accent">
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
										node.id === connection.to
											? 'border-accent-line bg-accent-bg text-accent'
											: 'border-line bg-subtle text-ink'
									]}
								>
									{connection.toLabel}
								</span>
								{#if connection.kind === 'test'}
									<span
										class="inline-flex rounded-full border border-line bg-subtle px-2 py-0.5 text-xs font-medium text-muted"
									>
										{typeLabels.tests()}
									</span>
								{/if}
							</div>
							{#if connection.label}
								<p class="mt-1 text-xs leading-relaxed wrap-anywhere text-muted">
									{connection.label}
								</p>
							{/if}
						</li>
					{/each}
				</ul>
			</div>
		{/if}
	</div>
</div>
