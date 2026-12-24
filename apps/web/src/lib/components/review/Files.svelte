<script lang="ts">
	import { RISKS, type ReviewResult } from '@pr-review-map/core';
	import { page } from '$app/state';
	import Button from '#lib/components/Button.svelte';
	import Panel from '#lib/components/Panel.svelte';
	import FileRow from '#lib/components/review/FileRow.svelte';
	import { fileButtonId } from '#lib/file-button-id.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { setReviewParams } from '#lib/url-params.ts';

	const PAGE_SIZE = 200;

	type Props = {
		reviewId: string;
		files: ReviewResult['files'];
		findings: ReviewResult['findings'];
		filesRead: string[];
		onread?: (path: string, read: boolean) => void;
	};

	let { reviewId, files, findings, filesRead, onread }: Props = $props();
	const searchId = $props.id();
	const numberFormat = new Intl.NumberFormat(getLocale());

	let search = $state(page.url.searchParams.get('q') ?? '');
	let limit = $state(PAGE_SIZE);

	const selected = $derived(page.url.searchParams.get('file'));
	const unreadOnly = $derived(page.url.searchParams.has('unread'));
	const read = $derived(new Set(filesRead));
	const sorted = $derived(files.toSorted((a, b) => RISKS.indexOf(a.risk) - RISKS.indexOf(b.risk)));
	const matching = $derived(
		sorted.filter(
			(file) =>
				file.path === selected ||
				(file.path.toLowerCase().includes(search.trim().toLowerCase()) &&
					!(unreadOnly && read.has(file.path)))
		)
	);
	const shownCount = $derived(
		Math.max(limit, matching.findIndex((file) => file.path === selected) + 1)
	);
	const totalLines = $derived(files.reduce((sum, file) => sum + file.added, 0));
	const linesLeft = $derived(
		files.reduce((sum, file) => (read.has(file.path) ? sum : sum + file.added), 0)
	);
</script>

<Panel title={m.files_title()}>
	<div
		class="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 rounded-md border border-line-subtle bg-subtle/60 p-3"
	>
		<div class="min-w-0 flex-1 basis-60">
			<label for={searchId} class="mb-1.5 block text-xs font-medium text-muted">
				{m.files_search()}
			</label>
			<input
				id={searchId}
				type="search"
				bind:value={search}
				onchange={() => setReviewParams(reviewId, { q: search.trim() })}
				class="min-h-11 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink shadow-2xs hover:border-line-strong"
			/>
		</div>
		{#if onread}
			<label class="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-ink">
				<input
					type="checkbox"
					checked={unreadOnly}
					onchange={(event) =>
						setReviewParams(reviewId, { unread: event.currentTarget.checked ? '1' : '' })}
					class="size-4 accent-link"
				/>
				{m.files_unread_only()}
			</label>
		{/if}
	</div>
	{#if onread}
		<p role="status" class="my-3 text-xs font-medium text-muted">
			{m.files_lines_left({
				left: numberFormat.format(linesLeft),
				total: numberFormat.format(totalLines)
			})}
		</p>
	{/if}

	<ul
		class={[
			'divide-y divide-line-subtle overflow-hidden rounded-md border border-line bg-surface',
			!onread && 'mt-4'
		]}
	>
		{#each matching.slice(0, shownCount) as file (file.path)}
			<FileRow
				{file}
				buttonId={fileButtonId(file.path)}
				findingCount={findings.filter((finding) => finding.path === file.path).length}
				read={read.has(file.path)}
				selected={file.path === selected}
				onread={onread && ((value: boolean) => onread(file.path, value))}
				onselect={() =>
					setReviewParams(reviewId, { file: file.path === selected ? '' : file.path })}
			/>
		{:else}
			<li class="px-4 py-6 text-center text-sm text-muted">{m.files_none_match()}</li>
		{/each}
	</ul>
	{#if matching.length > shownCount}
		<div class="mt-4">
			<Button onclick={() => (limit = shownCount + PAGE_SIZE)}>{m.files_show_more()}</Button>
		</div>
	{/if}
</Panel>
