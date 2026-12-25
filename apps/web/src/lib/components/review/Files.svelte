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
	import { githubFilePath } from '#lib/github-link.ts';

	const PAGE_SIZE = 200;

	type Props = {
		reviewId: string;
		pr: ReviewResult['pr'];
		files: ReviewResult['files'];
		findings: ReviewResult['findings'];
		filesRead: string[];
		highlightedFile?: string;
		onhighlightend?: () => void;
		returnFile?: string;
		returnOrigin?: 'map' | 'finding';
		onreturn?: () => void;
		onread?: (path: string, read: boolean) => void;
	};

	let {
		reviewId,
		pr,
		files,
		findings,
		filesRead,
		highlightedFile,
		onhighlightend,
		returnFile,
		returnOrigin,
		onreturn,
		onread
	}: Props = $props();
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
	const linesDone = $derived(totalLines - linesLeft);
</script>

<Panel title={m.files_title()}>
	<div class="rounded-md border border-line-subtle bg-subtle/60 p-3">
		<div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
			<div class="min-w-0 flex-1 basis-60">
				<label for={searchId} class="mb-1.5 block text-xs font-medium text-muted">
					{m.files_search()}
				</label>
				<div class="relative">
					<svg
						viewBox="0 0 16 16"
						aria-hidden="true"
						class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 fill-current text-muted"
					>
						<path
							d="M10.68 11.74a6 6 0 0 1-7.922-8.982 6 6 0 0 1 8.982 7.922l3.04 3.04a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215ZM11.5 7a4.499 4.499 0 1 0-8.997 0A4.499 4.499 0 0 0 11.5 7Z"
						/>
					</svg>
					<input
						id={searchId}
						type="search"
						bind:value={search}
						onchange={() => setReviewParams(reviewId, { q: search.trim() })}
						class="min-h-11 w-full rounded-md border border-line bg-surface pr-3 pl-9 text-sm text-ink shadow-2xs hover:border-line-strong"
					/>
				</div>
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
			<div class="mt-3 border-t border-line-subtle pt-3">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<p role="status" class="text-xs font-medium text-muted">
						{m.files_lines_left({
							left: numberFormat.format(linesLeft),
							total: numberFormat.format(totalLines)
						})}
					</p>
					{#if totalLines > 0}
						<span class="font-mono text-xs text-muted">
							{numberFormat.format(read.size)}/{numberFormat.format(files.length)}
						</span>
					{/if}
				</div>
				{#if totalLines > 0}
					<div class="mt-1.5 overflow-hidden rounded-full bg-line-subtle">
						<svg
							viewBox="0 0 {totalLines} 1"
							preserveAspectRatio="none"
							aria-hidden="true"
							class="block h-1.5 w-full"
						>
							<rect x="0" width={linesDone} height="1" class="fill-success" />
						</svg>
					</div>
				{/if}
			</div>
		{/if}
	</div>

	<ul
		class="mt-4 divide-y divide-line-subtle overflow-hidden rounded-md border border-line bg-surface"
	>
		{#each matching.slice(0, shownCount) as file (file.path)}
			<FileRow
				{file}
				buttonId={fileButtonId(file.path)}
				findingCount={findings.filter((finding) => finding.path === file.path).length}
				githubPath={githubFilePath(
					pr,
					file.status === 'deleted' ? (file.oldPath ?? file.path) : file.path,
					{
						isDeleted: file.status === 'deleted'
					}
				)}
				read={read.has(file.path)}
				selected={file.path === selected}
				highlighted={file.path === highlightedFile}
				{onhighlightend}
				returnLabel={file.path === returnFile && returnOrigin
					? returnOrigin === 'map'
						? m.back_to_map()
						: m.back_to_finding()
					: undefined}
				{onreturn}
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
