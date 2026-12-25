<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Button from '#lib/components/Button.svelte';
	import type { ImportFailure } from '#lib/import-failure.ts';
	import { m } from '#lib/paraglide/messages.js';
	import Icon from '#lib/components/Icon.svelte';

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
				<Icon name="upload" class="size-5" />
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
						<Icon name="check" class="size-5" />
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
						<Icon name="file" class="size-5" />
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
				<Icon name="upload" class="size-4" />
				{importing ? m.importing() : m.import_button()}
			</Button>
		</div>

		{#if problem}
			<div
				role="alert"
				class="animate-reveal mt-5 rounded-lg border border-accent-line bg-accent-bg px-4 py-3.5 text-sm"
			>
				<div class="flex items-start gap-2.5">
					<Icon name="x-circle" class="mt-0.5 size-4 shrink-0 text-accent" />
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
