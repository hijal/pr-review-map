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
	let importing = $state(false);
	let problem = $state<{ message: string; issues: ImportFailure['issues'] }>();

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

<div class="rounded-lg border border-line bg-surface p-5 shadow-2xs sm:p-6">
	<h1 class="text-2xl font-semibold tracking-tight text-ink">{m.import_title()}</h1>
	<p id="import-help" class="mt-2 text-sm text-muted">{m.import_help()}</p>

	<form class="mt-5" onsubmit={submit}>
		<label for="review-file" class="mb-1.5 block text-sm font-medium text-ink">
			{m.import_file()}
		</label>
		<div class="flex flex-wrap items-center gap-3">
			<input
				id="review-file"
				type="file"
				accept=".json,application/json"
				required
				aria-describedby="import-help"
				bind:files
				class="min-h-11 min-w-0 flex-1 basis-60 rounded-md border border-dashed border-line-strong bg-subtle/50 p-2 text-sm text-ink file:mr-3 file:rounded-md file:border file:border-line file:bg-control file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-ink hover:border-link"
			/>
			<Button type="submit" variant="primary" disabled={importing}>
				{importing ? m.importing() : m.import_button()}
			</Button>
		</div>
	</form>

	{#if problem}
		<div
			role="alert"
			class="mt-6 rounded-md border border-accent-line bg-accent-bg px-4 py-3.5 text-sm"
		>
			<p class="font-semibold text-accent">{problem.message}</p>
			{#if problem.issues.length > 0}
				<ul class="mt-2 list-disc space-y-1 pl-5 text-ink">
					{#each problem.issues.slice(0, MAX_ISSUES_SHOWN) as issue, index (index)}
						<li class="wrap-anywhere">
							{#if issue.path}<code class="font-mono text-xs font-semibold">
									{issue.path}
								</code>:{/if}
							{issue.message}
						</li>
					{/each}
				</ul>
			{/if}
			{#if problem.issues.length > MAX_ISSUES_SHOWN}
				<p class="mt-2 text-xs text-muted">
					{m.import_more_problems({ count: problem.issues.length - MAX_ISSUES_SHOWN })}
				</p>
			{/if}
		</div>
	{/if}
</div>
