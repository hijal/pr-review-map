<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Button from '#lib/components/Button.svelte';
	import type { ImportFailure } from '#lib/import-failure.ts';
	import { m } from '#lib/paraglide/messages.js';

	const MAX_ISSUES_SHOWN = 10;

	const reasonLabels: Record<ImportFailure['reason'], () => string> = {
		'not-json': m.import_not_json,
		'unknown-version': m.import_unknown_version,
		invalid: m.import_invalid,
		'too-large': m.import_too_large
	};

	let files = $state<FileList>();
	let dragging = $state(false);
	let importing = $state(false);
	let problem = $state<{ message: string; issues: ImportFailure['issues'] }>();

	const selectedFile = $derived(files?.[0]);

	function formatSize(bytes: number) {
		if (bytes < 1024) {
			return `${bytes} B`;
		}
		if (bytes < 1024 * 1024) {
			return `${(bytes / 1024).toFixed(1)} KB`;
		}
		return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
	}

	async function send(file: File) {
		const response = await fetch('/api/reviews/import', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: file
		});
		if (response.ok) {
			const { id } = (await response.json()) as { id: string };
			await goto(resolve('/reviews/[id]', { id }));
			return;
		}
		const failure = (await response.json()) as ImportFailure;
		problem = { message: reasonLabels[failure.reason](), issues: failure.issues };
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		const file = files?.[0];
		if (!file) {
			return;
		}

		importing = true;
		problem = undefined;
		try {
			await send(file);
		} catch {
			problem = { message: m.import_failed(), issues: [] };
		} finally {
			importing = false;
		}
	}
</script>

<svelte:head>
	<title>{m.import_title()} · {m.app_name()}</title>
</svelte:head>

<div class="animate-enter overflow-hidden rounded-xl border border-line bg-surface shadow-xs">
	<div class="border-b border-line bg-subtle/70 px-5 py-5 sm:px-7">
		<div class="flex items-start gap-3.5">
			<div
				class="flex size-10 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-link shadow-2xs"
			>
				<svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" class="size-5">
					<path
						d="M2.75 14A1.75 1.75 0 0 1 1 12.25v-2.5a.75.75 0 0 1 1.5 0v2.5c0 .138.112.25.25.25h10.5a.25.25 0 0 0 .25-.25v-2.5a.75.75 0 0 1 1.5 0v2.5A1.75 1.75 0 0 1 13.25 14ZM11.78 4.72a.749.749 0 1 1-1.06 1.06L8.75 3.811V9.5a.75.75 0 0 1-1.5 0V3.811L5.28 5.78a.749.749 0 1 1-1.06-1.06l3.25-3.25a.749.749 0 0 1 1.06 0l3.25 3.25Z"
					/>
				</svg>
			</div>
			<div class="min-w-0">
				<h1 class="text-2xl font-semibold tracking-tight text-ink">{m.import_title()}</h1>
				<p id="import-help" class="mt-1 text-sm text-muted">{m.import_help()}</p>
			</div>
		</div>
	</div>

	<form class="p-5 sm:p-7" onsubmit={submit}>
		<label for="review-file" class="mb-2 block text-sm font-medium text-ink">
			{m.import_file()}
		</label>

		<div
			class={[
				'relative flex min-h-44 flex-col items-center justify-center rounded-lg border-2 border-dashed px-4 py-8 text-center transition-colors duration-150 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-link motion-reduce:transition-none',
				dragging
					? 'border-link bg-link-bg/40'
					: selectedFile
						? 'border-success-line bg-success-bg/25'
						: 'border-line-strong/70 bg-subtle/40 hover:border-link hover:bg-subtle/80'
			]}
		>
			<input
				id="review-file"
				type="file"
				accept=".json,application/json"
				required
				aria-describedby="import-help"
				bind:files
				ondragenter={() => (dragging = true)}
				ondragleave={() => (dragging = false)}
				ondrop={() => (dragging = false)}
				class="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
			/>

			{#if selectedFile}
				<div class="animate-reveal pointer-events-none flex flex-col items-center">
					<div
						class="mb-3 flex size-11 items-center justify-center rounded-full border border-success-line bg-success-bg text-success shadow-2xs"
					>
						<svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" class="size-5">
							<path
								d="M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z"
							/>
						</svg>
					</div>
					<p class="max-w-full font-mono text-sm font-semibold break-all text-ink">
						{selectedFile.name}
					</p>
					<span
						class="mt-1.5 rounded-full border border-line bg-surface px-2.5 py-0.5 font-mono text-xs text-muted tabular-nums"
					>
						{formatSize(selectedFile.size)}
					</span>
				</div>
			{:else}
				<div class="pointer-events-none flex flex-col items-center">
					<div
						class="mb-3 flex size-11 items-center justify-center rounded-full border border-line bg-surface text-muted shadow-2xs"
					>
						<svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" class="size-5">
							<path
								d="M2 1.75C2 .784 2.784 0 3.75 0h6.586c.464 0 .909.184 1.237.513l2.914 2.914c.329.328.513.773.513 1.237v9.586A1.75 1.75 0 0 1 13.25 16h-9.5A1.75 1.75 0 0 1 2 14.25Zm1.75-.25a.25.25 0 0 0-.25.25v12.5c0 .138.112.25.25.25h9.5a.25.25 0 0 0 .25-.25V6h-2.75A1.75 1.75 0 0 1 9 4.25V1.5Zm6.75.062V4.25c0 .138.112.25.25.25h2.688l-.011-.013-2.914-2.914-.013-.011Z"
							/>
						</svg>
					</div>
					<p class="text-sm font-medium text-ink">{m.import_file()}</p>
					<p class="mt-1.5 flex items-center gap-1.5 text-xs text-muted">
						<span class="rounded border border-line bg-surface px-1.5 py-0.5 font-mono">
							review.json
						</span>
						<span aria-hidden="true">·</span>
						<span class="font-mono">≤ 5 MB</span>
					</p>
				</div>
			{/if}
		</div>

		<div
			class="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line-subtle pt-4"
		>
			<span class="font-mono text-xs text-muted">
				{selectedFile ? `${selectedFile.name} (${formatSize(selectedFile.size)})` : '.json'}
			</span>
			<Button type="submit" variant="primary" disabled={importing}>
				<svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" class="size-4">
					<path
						d="M2.75 14A1.75 1.75 0 0 1 1 12.25v-2.5a.75.75 0 0 1 1.5 0v2.5c0 .138.112.25.25.25h10.5a.25.25 0 0 0 .25-.25v-2.5a.75.75 0 0 1 1.5 0v2.5A1.75 1.75 0 0 1 13.25 14ZM11.78 4.72a.749.749 0 1 1-1.06 1.06L8.75 3.811V9.5a.75.75 0 0 1-1.5 0V3.811L5.28 5.78a.749.749 0 1 1-1.06-1.06l3.25-3.25a.749.749 0 0 1 1.06 0l3.25 3.25Z"
					/>
				</svg>
				{importing ? m.importing() : m.import_button()}
			</Button>
		</div>

		{#if problem}
			<div
				role="alert"
				class="animate-reveal mt-5 rounded-lg border border-accent-line bg-accent-bg px-4 py-3.5 text-sm"
			>
				<div class="flex items-start gap-2.5">
					<svg
						aria-hidden="true"
						viewBox="0 0 16 16"
						fill="currentColor"
						class="mt-0.5 size-4 shrink-0 text-accent"
					>
						<path
							d="M2.343 13.657A8 8 0 1 1 13.658 2.343 8 8 0 0 1 2.343 13.657ZM6.03 4.97a.751.751 0 0 0-1.042.018.751.751 0 0 0-.018 1.042L6.94 8 4.97 9.97a.749.749 0 0 0 .326 1.275.749.749 0 0 0 .734-.215L8 9.06l1.97 1.97a.749.749 0 0 0 1.275-.326.749.749 0 0 0-.215-.734L9.06 8l1.97-1.97a.749.749 0 0 0-.326-1.275.749.749 0 0 0-.734.215L8 6.94Z"
						/>
					</svg>
					<div class="min-w-0 flex-1">
						<p class="font-semibold text-accent">{problem.message}</p>
						{#if problem.issues.length > 0}
							<ul class="mt-2.5 space-y-1.5 text-ink">
								{#each problem.issues.slice(0, MAX_ISSUES_SHOWN) as issue, index (index)}
									<li class="flex flex-wrap items-baseline gap-1.5 wrap-anywhere">
										{#if issue.path}
											<code
												class="rounded border border-accent-line/60 bg-surface px-1.5 py-0.5 font-mono text-xs font-semibold text-ink"
											>
												{issue.path}
											</code>
										{/if}
										<span>{issue.message}</span>
									</li>
								{/each}
							</ul>
						{/if}
						{#if problem.issues.length > MAX_ISSUES_SHOWN}
							<p class="mt-2.5 text-xs text-muted">
								{m.import_more_problems({ count: problem.issues.length - MAX_ISSUES_SHOWN })}
							</p>
						{/if}
					</div>
				</div>
			</div>
		{/if}
	</form>
</div>
