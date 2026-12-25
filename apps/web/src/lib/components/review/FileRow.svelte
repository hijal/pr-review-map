<script lang="ts">
	import type { ReviewResult } from '@pr-review-map/core';
	import { m } from '#lib/paraglide/messages.js';
	import { fileStatusLabels, riskLabels } from '#lib/review-labels.ts';

	type Props = {
		file: ReviewResult['files'][number];
		buttonId: string;
		findingCount: number;
		githubPath?: string;
		read: boolean;
		selected: boolean;
		highlighted?: boolean;
		onhighlightend?: () => void;
		returnLabel?: string;
		onreturn?: () => void;
		onread?: (read: boolean) => void;
		onselect: () => void;
	};

	const DIFF_BLOCKS = 5;

	let {
		file,
		buttonId,
		findingCount,
		githubPath,
		read,
		selected,
		highlighted = false,
		onhighlightend,
		returnLabel,
		onreturn,
		onread,
		onselect
	}: Props = $props();
	const detailsId = $props.id();

	const riskStyle: Record<ReviewResult['files'][number]['risk'], string> = {
		high: 'border-accent-line bg-accent-bg text-accent',
		medium: 'border-attention-line bg-attention-bg text-attention',
		low: 'border-line bg-subtle text-muted'
	};
	const statusDot: Record<ReviewResult['files'][number]['status'], string> = {
		added: 'fill-success',
		modified: 'fill-attention',
		renamed: 'fill-link',
		deleted: 'fill-accent'
	};
	const blockFill = { add: 'fill-success', del: 'fill-accent', empty: 'fill-line' } as const;

	const slash = $derived(file.path.lastIndexOf('/'));
	const dir = $derived(slash === -1 ? '' : file.path.slice(0, slash + 1));
	const name = $derived(slash === -1 ? file.path : file.path.slice(slash + 1));
	const blocks = $derived.by(() => {
		const total = file.added + file.deleted;
		if (file.binary || total === 0) {
			return [];
		}
		const filled = Math.min(DIFF_BLOCKS, total);
		let added = Math.round((file.added / total) * filled);
		if (file.added > 0 && added === 0) {
			added = 1;
		}
		if (file.deleted > 0 && added === filled) {
			added = filled - 1;
		}
		const deleted = filled - added;
		return Array.from({ length: DIFF_BLOCKS }, (_, index) =>
			index < added ? 'add' : index < added + deleted ? 'del' : 'empty'
		);
	});
</script>

<li
	onanimationend={highlighted ? onhighlightend : undefined}
	class={[
		'border-l-4 transition-colors motion-reduce:transition-none',
		highlighted && 'animate-file-focus',
		selected
			? 'border-l-accent bg-subtle/50'
			: read
				? 'border-l-transparent bg-subtle/30 hover:bg-subtle/60'
				: 'border-l-transparent hover:bg-subtle/50'
	]}
>
	<div class="flex items-center gap-1 pr-3 pl-1">
		{#if onread}
			<label class="flex size-11 shrink-0 cursor-pointer items-center justify-center">
				<input
					type="checkbox"
					checked={read}
					aria-label={m.file_mark_read({ path: file.path })}
					onchange={(event) => onread(event.currentTarget.checked)}
					class="size-4 accent-link"
				/>
			</label>
		{/if}
		<button
			id={buttonId}
			aria-expanded={selected}
			aria-controls={selected ? detailsId : undefined}
			onclick={onselect}
			class={[
				'flex min-h-11 min-w-0 flex-1 cursor-pointer flex-col justify-between gap-1.5 py-2 text-left sm:flex-row sm:items-center sm:gap-4',
				!onread && 'pl-2'
			]}
		>
			<span class="flex min-w-0 items-center gap-2">
				<svg
					viewBox="0 0 16 16"
					aria-hidden="true"
					class={[
						'size-4 shrink-0 fill-current text-muted transition-transform motion-reduce:transition-none',
						selected && 'rotate-90'
					]}
				>
					<path
						d="M6.22 3.22a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042L9.94 8 6.22 4.28a.75.75 0 0 1 0-1.06Z"
					/>
				</svg>
				<svg viewBox="0 0 8 8" aria-hidden="true" class="size-2 shrink-0">
					<circle cx="4" cy="4" r="4" class={statusDot[file.status]} />
				</svg>
				<span class="min-w-0 font-mono text-sm wrap-anywhere">
					{#if dir}<span class="text-muted">{dir}</span>{/if}<span
						class={read ? 'text-muted' : 'font-medium text-ink'}
					>
						{name}
					</span>
				</span>
			</span>

			<span class="flex shrink-0 flex-wrap items-center gap-2 pl-6 text-xs sm:pl-0">
				{#if findingCount > 0}
					<span
						class="inline-flex rounded-full border border-accent-line bg-accent-bg px-2 py-0.5 font-semibold text-accent"
					>
						{m.file_findings({ count: findingCount })}
					</span>
				{/if}
				<span
					class={['inline-flex rounded-full border px-2 py-0.5 font-medium', riskStyle[file.risk]]}
				>
					{riskLabels[file.risk]()}
				</span>
				<span class="text-muted">{fileStatusLabels[file.status]()}</span>
				{#if file.binary}
					<span class="rounded border border-line bg-subtle px-1.5 py-0.5 font-mono text-muted">
						{m.binary()}
					</span>
				{:else}
					<span class="inline-flex items-center gap-1.5 font-mono">
						{#if file.added > 0}
							<span class="font-medium text-success">+{file.added}</span>
						{/if}
						{#if file.deleted > 0}
							<span class="font-medium text-accent">−{file.deleted}</span>
						{/if}
						{#if file.added === 0 && file.deleted === 0}
							<span class="text-muted">0</span>
						{/if}
						{#if blocks.length > 0}
							<svg viewBox="0 0 46 8" aria-hidden="true" class="hidden h-2 w-11 shrink-0 sm:block">
								{#each blocks as kind, index (index)}
									<rect
										x={index * 10}
										y="0"
										width="6"
										height="8"
										rx="1.5"
										class={blockFill[kind]}
									/>
								{/each}
							</svg>
						{/if}
					</span>
				{/if}
			</span>
		</button>
	</div>
	{#if selected}
		<div
			id={detailsId}
			class={[
				'animate-reveal space-y-2 border-t border-line-subtle bg-subtle/60 px-4 py-3 text-sm wrap-anywhere',
				onread && 'sm:pl-14'
			]}
		>
			<p class="leading-relaxed text-ink">{file.summary}</p>
			<p class="text-xs leading-relaxed text-muted">
				<span class="font-semibold text-ink">{riskLabels[file.risk]()}:</span>
				{file.reason}
			</p>
			{#if file.oldPath || file.identicalTo || !file.wasRead}
				<div class="flex flex-wrap gap-2 pt-0.5 text-xs">
					{#if file.oldPath}
						<p class="rounded border border-line bg-surface px-2 py-1 font-mono text-muted">
							{m.file_renamed({ path: file.oldPath })}
						</p>
					{/if}
					{#if file.identicalTo}
						<p class="rounded border border-line bg-surface px-2 py-1 font-mono text-muted">
							{m.file_identical({ path: file.identicalTo })}
						</p>
					{/if}
					{#if !file.wasRead}
						<p
							class="rounded border border-attention-line bg-attention-bg px-2 py-1 font-medium text-attention"
						>
							{m.file_not_opened()}
						</p>
					{/if}
				</div>
			{/if}
			{#if githubPath || (returnLabel && onreturn)}
				<div class="flex flex-wrap items-center gap-4 pt-0.5">
					{#if returnLabel && onreturn}
						<button
							type="button"
							onclick={onreturn}
							class="inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-ink motion-reduce:transition-none"
						>
							<svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" class="size-3.5">
								<path
									d="M3.47 7.78a.75.75 0 0 1 0-1.06l4.25-4.25a.75.75 0 0 1 1.06 0l4.25 4.25a.751.751 0 0 1-.018 1.042.751.751 0 0 1-1.042.018L9 4.81v7.44a.75.75 0 0 1-1.5 0V4.81L4.53 7.78a.75.75 0 0 1-1.06 0Z"
								/>
							</svg>
							<span>{returnLabel}</span>
						</button>
					{/if}
					{#if githubPath}
						<a
							href="https://github.com/{githubPath}"
							target="_blank"
							rel="noreferrer"
							aria-label={m.open_file_github_name({ path: file.path })}
							class="inline-flex min-h-11 items-center gap-1.5 text-xs font-medium text-link hover:underline"
						>
							<span>{m.open_file_github()}</span>
							<svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" class="size-3.5">
								<path
									d="M3.75 2h3.5a.75.75 0 0 1 0 1.5h-3.5a.25.25 0 0 0-.25.25v8.5c0 .138.112.25.25.25h8.5a.25.25 0 0 0 .25-.25v-3.5a.75.75 0 0 1 1.5 0v3.5A1.75 1.75 0 0 1 12.25 14h-8.5A1.75 1.75 0 0 1 2 12.25v-8.5C2 2.784 2.784 2 3.75 2Zm6.854-1h4.146a.25.25 0 0 1 .25.25v4.146a.25.25 0 0 1-.427.177L13.03 4.03 9.28 7.78a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042l3.75-3.75-1.543-1.543A2.25 2.25 0 0 1 10.604 1Z"
								/>
							</svg>
						</a>
					{/if}
				</div>
			{/if}
		</div>
	{/if}
</li>
