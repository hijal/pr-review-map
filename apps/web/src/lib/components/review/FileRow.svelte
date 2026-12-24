<script lang="ts">
	import type { ReviewResult } from '@pr-review-map/core';
	import { m } from '#lib/paraglide/messages.js';
	import { fileStatusLabels, riskLabels } from '#lib/review-labels.ts';

	type Props = {
		file: ReviewResult['files'][number];
		buttonId: string;
		findingCount: number;
		read: boolean;
		selected: boolean;
		onread?: (read: boolean) => void;
		onselect: () => void;
	};

	let { file, buttonId, findingCount, read, selected, onread, onselect }: Props = $props();
	const detailsId = $props.id();

	const riskStyle: Record<ReviewResult['files'][number]['risk'], string> = {
		high: 'border-accent-line bg-accent-bg text-accent',
		medium: 'border-attention-line bg-attention-bg text-attention',
		low: 'border-line bg-subtle text-muted'
	};
</script>

<li
	class={[
		'border-l-4 transition-colors motion-reduce:transition-none',
		selected ? 'border-accent bg-subtle/50' : 'border-transparent hover:bg-subtle/40'
	]}
>
	<div class="flex items-start gap-1 px-2">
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
			class="min-h-11 min-w-0 flex-1 cursor-pointer py-2.5 pr-2 text-left"
		>
			<span
				class={[
					'block font-mono text-sm font-medium wrap-anywhere',
					read ? 'text-muted' : 'text-ink'
				]}
			>
				{file.path}
			</span>
			<span class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
				<span
					class={['inline-flex rounded-full border px-2 py-0.5 font-medium', riskStyle[file.risk]]}
				>
					{riskLabels[file.risk]()}
				</span>
				<span>{fileStatusLabels[file.status]()}</span>
				<span>·</span>
				{#if file.binary}
					<span>{m.binary()}</span>
				{:else}
					<span class="font-mono">
						<span class="font-medium text-success">+{file.added}</span>
						<span class="font-medium text-accent">−{file.deleted}</span>
					</span>
				{/if}
				{#if findingCount > 0}
					<span>·</span>
					<span class="font-medium text-ink">{m.file_findings({ count: findingCount })}</span>
				{/if}
			</span>
		</button>
	</div>
	{#if selected}
		<div
			id={detailsId}
			class={[
				'space-y-1.5 border-t border-line-subtle bg-subtle/60 px-4 py-3 text-sm wrap-anywhere',
				onread && 'sm:pl-14'
			]}
		>
			<p class="text-ink">{file.summary}</p>
			<p class="text-muted">
				<span class="font-medium text-ink">{riskLabels[file.risk]()}:</span>
				{file.reason}
			</p>
			{#if file.oldPath}
				<p class="font-mono text-xs text-muted">{m.file_renamed({ path: file.oldPath })}</p>
			{/if}
			{#if file.identicalTo}
				<p class="font-mono text-xs text-muted">{m.file_identical({ path: file.identicalTo })}</p>
			{/if}
			{#if !file.wasRead}
				<p class="font-medium text-attention">{m.file_not_opened()}</p>
			{/if}
		</div>
	{/if}
</li>
