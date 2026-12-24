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
</script>

<li class={['border-l-4 pl-2', selected ? 'border-accent' : 'border-transparent']}>
	<div class="flex items-start gap-1">
		{#if onread}
			<label class="flex size-11 shrink-0 cursor-pointer items-center justify-center">
				<input
					type="checkbox"
					checked={read}
					aria-label={m.file_mark_read({ path: file.path })}
					onchange={(event) => onread(event.currentTarget.checked)}
					class="size-5 accent-ink"
				/>
			</label>
		{/if}
		<button
			id={buttonId}
			aria-expanded={selected}
			aria-controls={selected ? detailsId : undefined}
			onclick={onselect}
			class="min-h-11 min-w-0 flex-1 cursor-pointer py-2 text-left"
		>
			<span class="block font-mono text-sm wrap-anywhere">{file.path}</span>
			<span class="block text-sm text-muted">
				<span class={file.risk === 'high' ? 'font-medium text-accent' : undefined}>
					{riskLabels[file.risk]()}
				</span>
				· {fileStatusLabels[file.status]()} ·
				{file.binary ? m.binary() : `+${file.added} −${file.deleted}`}
				{#if findingCount > 0}
					· {m.file_findings({ count: findingCount })}
				{/if}
			</span>
		</button>
	</div>
	{#if selected}
		<div id={detailsId} class={['space-y-1 pb-4 wrap-anywhere', onread && 'pl-12']}>
			<p>{file.summary}</p>
			<p>{riskLabels[file.risk]()}: {file.reason}</p>
			{#if file.oldPath}
				<p>{m.file_renamed({ path: file.oldPath })}</p>
			{/if}
			{#if file.identicalTo}
				<p>{m.file_identical({ path: file.identicalTo })}</p>
			{/if}
			{#if !file.wasRead}
				<p class="font-medium">{m.file_not_opened()}</p>
			{/if}
		</div>
	{/if}
</li>
