<script lang="ts">
	import { FINDING_TYPES, RISKS, type ReviewResult } from '@pr-review-map/core';
	import Button from '#lib/components/Button.svelte';
	import Filter from '#lib/components/Filter.svelte';
	import Panel from '#lib/components/Panel.svelte';
	import Finding from '#lib/components/review/Finding.svelte';
	import type { ReviewCode } from '#lib/code-tokens.ts';
	import { formatFindingsComment } from '#lib/findings-comment.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { severityLabels, typeLabels } from '#lib/review-labels.ts';
	import { getChoice, setReviewParams } from '#lib/url-params.ts';
	import { githubFilePath } from '#lib/github-link.ts';

	type Props = {
		reviewId: string;
		pr: ReviewResult['pr'];
		files: ReviewResult['files'];
		findings: ReviewResult['findings'];
		dropped: ReviewResult['dropped'];
		code: ReviewCode;
		dismissed: string[];
		onselectfile: (path: string) => void;
		ondismiss?: (id: string, dismissed: boolean) => void;
	};

	let { reviewId, pr, files, findings, dropped, code, dismissed, onselectfile, ondismiss }: Props =
		$props();

	const severity = $derived(getChoice('severity', RISKS));
	const type = $derived(getChoice('type', FINDING_TYPES));
	const sorted = $derived(
		findings.toSorted((a, b) => RISKS.indexOf(a.severity) - RISKS.indexOf(b.severity))
	);
	const open = $derived(sorted.filter((finding) => !dismissed.includes(finding.id)));
	const closed = $derived(sorted.filter((finding) => dismissed.includes(finding.id)));
	const shown = $derived(
		open.filter(
			(finding) =>
				(severity === undefined || finding.severity === severity) &&
				(type === undefined || finding.type === type)
		)
	);

	let copyMessage = $state('');

	async function copy() {
		try {
			await navigator.clipboard.writeText(formatFindingsComment(open));
			copyMessage = m.copied();
		} catch {
			copyMessage = m.copy_failed();
		}
	}
	const filesByPath = $derived(new Map(files.map((file) => [file.path, file])));

	function getGithubPath(finding: ReviewResult['findings'][number]) {
		const file = filesByPath.get(finding.path);
		const isDeleted = file?.status === 'deleted';
		return githubFilePath(pr, isDeleted ? (file.oldPath ?? finding.path) : finding.path, {
			line: finding.line,
			isDeleted
		});
	}
</script>

<Panel title={m.findings_title()}>
	{#if findings.length === 0}
		<p class="text-sm text-muted">{m.findings_none()}</p>
	{:else}
		<div
			class="flex flex-wrap items-end justify-between gap-3 rounded-md border border-line-subtle bg-subtle/60 p-3"
		>
			<div class="flex flex-wrap items-end gap-3">
				<Filter
					label={m.filter_severity()}
					value={severity}
					options={RISKS.map((value) => ({ value, label: severityLabels[value]() }))}
					onchange={(value: string) => setReviewParams(reviewId, { severity: value })}
				/>
				<Filter
					label={m.filter_type()}
					value={type}
					options={FINDING_TYPES.map((value) => ({ value, label: typeLabels[value]() }))}
					onchange={(value: string) => setReviewParams(reviewId, { type: value })}
				/>
			</div>
			<Button onclick={copy} disabled={open.length === 0}>
				{m.copy_findings({ count: open.length })}
			</Button>
		</div>
		<p role="status" class="mt-2 text-xs text-muted">{copyMessage}</p>

		<div class="mt-4 space-y-4">
			{#each shown as finding (finding.id)}
				<Finding
					{finding}
					code={code.get(finding.id)}
					githubPath={getGithubPath(finding)}
					{onselectfile}
					ondismiss={ondismiss && (() => ondismiss(finding.id, true))}
				/>
			{:else}
				<p
					class="rounded-md border border-line-subtle bg-subtle/40 px-4 py-6 text-center text-sm text-muted"
				>
					{m.findings_none_match()}
				</p>
			{/each}
		</div>

		{#if closed.length > 0}
			<details class="mt-6 rounded-md border border-line bg-subtle/40 px-4">
				<summary class="min-h-11 cursor-pointer py-3 text-sm font-medium text-muted">
					{m.dismissed_title({ count: closed.length })}
				</summary>
				<ul class="divide-y divide-line-subtle border-t border-line-subtle py-1">
					{#each closed as finding (finding.id)}
						<li class="flex flex-wrap items-center justify-between gap-3 py-2.5">
							<span class="min-w-0 flex-1 basis-60 text-sm wrap-anywhere text-muted">
								{finding.title}
							</span>
							<Button
								aria-label={m.restore_name({ title: finding.title })}
								onclick={() => ondismiss?.(finding.id, false)}
							>
								{m.restore()}
							</Button>
						</li>
					{/each}
				</ul>
			</details>
		{/if}
	{/if}

	{#if dropped.length > 0}
		<details class="group mt-6 overflow-hidden rounded-md border border-line bg-surface">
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
					<span>{m.dropped_title({ count: dropped.length })}</span>
				</span>
			</summary>
			<div class="animate-reveal border-t border-line-subtle">
				<p class="border-b border-line-subtle bg-subtle/30 px-4 py-2 text-xs text-muted">
					{m.dropped_help()}
				</p>
				<ul class="divide-y divide-line-subtle">
					{#each dropped as item, index (index)}
						<li class="px-4 py-3 wrap-anywhere">
							<p class="text-sm font-medium text-ink">{item.title}</p>
							{#if item.reason}
								<p class="mt-1 text-xs leading-relaxed text-muted">{item.reason}</p>
							{/if}
						</li>
					{/each}
				</ul>
			</div>
		</details>
	{/if}
</Panel>
