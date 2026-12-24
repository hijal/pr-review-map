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

	type Props = {
		reviewId: string;
		findings: ReviewResult['findings'];
		code: ReviewCode;
		dismissed: string[];
		onselectfile: (path: string) => void;
		ondismiss?: (id: string, dismissed: boolean) => void;
	};

	let { reviewId, findings, code, dismissed, onselectfile, ondismiss }: Props = $props();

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
</script>

<Panel title={m.findings_title()}>
	{#if findings.length === 0}
		<p>{m.findings_none()}</p>
	{:else}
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
			<Button onclick={copy} disabled={open.length === 0}>
				{m.copy_findings({ count: open.length })}
			</Button>
		</div>
		<p role="status" class="mt-2 text-sm">{copyMessage}</p>

		<div class="divide-y divide-line">
			{#each shown as finding (finding.id)}
				<Finding
					{finding}
					code={code.get(finding.id)}
					{onselectfile}
					ondismiss={ondismiss && (() => ondismiss(finding.id, true))}
				/>
			{:else}
				<p class="py-4">{m.findings_none_match()}</p>
			{/each}
		</div>

		{#if closed.length > 0}
			<details class="border-t border-line">
				<summary class="min-h-11 cursor-pointer py-3 font-medium">
					{m.dismissed_title({ count: closed.length })}
				</summary>
				<ul>
					{#each closed as finding (finding.id)}
						<li class="flex flex-wrap items-center justify-between gap-3 py-2">
							<span class="min-w-0 flex-1 basis-60 wrap-anywhere">{finding.title}</span>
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
</Panel>
