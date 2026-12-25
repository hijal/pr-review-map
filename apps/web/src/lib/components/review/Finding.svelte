<script lang="ts">
	import type { ReviewResult } from '@pr-review-map/core';
	import Button from '#lib/components/Button.svelte';
	import CodeBlock from '#lib/components/CodeBlock.svelte';
	import type { FindingCode } from '#lib/code-tokens.ts';
	import { formatFindingComment, formatLocation } from '#lib/findings-comment.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { severityLabels, typeLabels } from '#lib/review-labels.ts';
	import Icon from '#lib/components/Icon.svelte';

	type Props = {
		finding: ReviewResult['findings'][number];
		code?: FindingCode;
		githubPath?: string;
		onselectfile: (path: string) => void;
		ondismiss?: () => void;
	};

	let { finding, code, githubPath, onselectfile, ondismiss }: Props = $props();

	const severityBadge: Record<ReviewResult['findings'][number]['severity'], string> = {
		high: 'border-accent-line bg-accent-bg text-accent',
		medium: 'border-attention-line bg-attention-bg text-attention',
		low: 'border-line bg-surface text-muted'
	};

	let copyMessage = $state('');

	async function copy() {
		try {
			await navigator.clipboard.writeText(formatFindingComment(finding));
			copyMessage = m.copied_short();
		} catch {
			copyMessage = m.copy_failed();
		}
	}
</script>

<article class="overflow-hidden rounded-lg border border-line bg-surface shadow-2xs">
	<div
		class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line bg-subtle px-4 py-2"
	>
		<div class="flex flex-wrap items-center gap-2 text-xs font-medium">
			<span
				class={[
					'inline-flex items-center rounded-full border px-2.5 py-0.5 font-semibold',
					severityBadge[finding.severity]
				]}
			>
				{severityLabels[finding.severity]()}
			</span>
			<span
				class="inline-flex items-center rounded-full border border-line bg-surface px-2.5 py-0.5 text-muted"
			>
				{typeLabels[finding.type]()}
			</span>
		</div>
		<button
			class="min-h-11 cursor-pointer text-left font-mono text-xs font-medium wrap-anywhere text-link hover:underline"
			aria-label={m.finding_location({ path: formatLocation(finding) })}
			onclick={() => onselectfile(finding.path)}
		>
			{formatLocation(finding)}
		</button>
	</div>

	<div class="p-4">
		<h3 class="text-base font-semibold wrap-anywhere text-ink">{finding.title}</h3>
		<p class="mt-2 text-sm leading-relaxed wrap-anywhere text-ink">{finding.detail}</p>
		<CodeBlock label={m.evidence()} code={finding.evidence} tokens={code?.evidence} />
		<p class="mt-2 text-xs text-muted">
			{finding.method === 'ran' ? m.method_ran() : m.method_read()}
		</p>
		{#if finding.fix}
			<div class="mt-4 rounded-md border border-line-subtle bg-subtle/40 p-3.5">
				<h4 class="text-sm font-semibold text-ink">{m.fix_title()}</h4>
				<p class="mt-1 text-sm wrap-anywhere text-ink">{finding.fix.note}</p>
				<CodeBlock label={m.fix_before()} code={finding.fix.before} tokens={code?.before} />
				<CodeBlock label={m.fix_after()} code={finding.fix.after} tokens={code?.after} />
			</div>
		{/if}
		<div class="mt-4 flex flex-wrap items-center gap-2 border-t border-line-subtle pt-3">
			<Button aria-label={m.copy_finding_name({ title: finding.title })} onclick={copy}>
				<svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" class="size-3.5 text-muted">
					<path
						d="M0 6.75C0 5.784.784 5 1.75 5h1.5a.75.75 0 0 1 0 1.5h-1.5a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-1.5a.75.75 0 0 1 1.5 0v1.5A1.75 1.75 0 0 1 9.25 16h-7.5A1.75 1.75 0 0 1 0 14.25Z"
					/>
					<path
						d="M5 1.75C5 .784 5.784 0 6.75 0h7.5C15.216 0 16 .784 16 1.75v7.5A1.75 1.75 0 0 1 14.25 11h-7.5A1.75 1.75 0 0 1 5 9.25Zm1.75-.25a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-7.5a.25.25 0 0 0-.25-.25Z"
					/>
				</svg>
				{m.copy_finding()}
			</Button>
			{#if githubPath}
				<a
					href="https://github.com/{githubPath}"
					target="_blank"
					rel="noreferrer"
					aria-label={m.open_file_github_name({ path: formatLocation(finding) })}
					class="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-line bg-control px-3.5 text-sm font-medium text-ink shadow-2xs transition-[background-color,border-color,color,transform] duration-150 hover:border-line-strong hover:bg-control-hover active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100"
				>
					<span>{m.open_file_github()}</span>
					<Icon name="external-link" class="size-3.5 text-muted" />
				</a>
			{/if}
			{#if ondismiss}
				<Button aria-label={m.dismiss_name({ title: finding.title })} onclick={ondismiss}>
					{m.dismiss()}
				</Button>
			{/if}
			{#if copyMessage}
				<p role="status" class="text-xs text-muted">{copyMessage}</p>
			{/if}
		</div>
	</div>
</article>
