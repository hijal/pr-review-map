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

<h1 class="text-2xl font-bold">{m.import_title()}</h1>
<p id="import-help" class="mt-2">{m.import_help()}</p>

<form class="mt-6" onsubmit={submit}>
	<label for="review-file" class="mb-2 block font-medium">{m.import_file()}</label>
	<div class="flex flex-wrap gap-3">
		<input
			id="review-file"
			type="file"
			accept=".json,application/json"
			required
			aria-describedby="import-help"
			bind:files
			class="min-h-11 min-w-0 flex-1 basis-60 rounded border border-ink p-2"
		/>
		<Button type="submit" disabled={importing}>
			{importing ? m.importing() : m.import_button()}
		</Button>
	</div>
</form>

{#if problem}
	<div role="alert" class="mt-6 border-l-4 border-ink pl-4">
		<p class="font-medium">{problem.message}</p>
		<ul class="mt-2 space-y-1 text-sm">
			{#each problem.issues.slice(0, MAX_ISSUES_SHOWN) as issue, index (index)}
				<li class="wrap-anywhere">
					{#if issue.path}<code class="font-bold">{issue.path}</code>:{/if}
					{issue.message}
				</li>
			{/each}
		</ul>
		{#if problem.issues.length > MAX_ISSUES_SHOWN}
			<p class="mt-2 text-sm">
				{m.import_more_problems({ count: problem.issues.length - MAX_ISSUES_SHOWN })}
			</p>
		{/if}
	</div>
{/if}
