<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import Panel from '#lib/components/Panel.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { ConnectionChecks } from '#lib/settings-api.ts';

	const keyLabels: Record<ConnectionChecks['keys'][number]['result'], () => string> = {
		works: m.check_works,
		missing: m.check_missing,
		refused: m.check_refused,
		unreachable: m.check_unreachable
	};

	let checks = $state<ConnectionChecks>();
	let checking = $state(false);
	let failed = $state(false);

	const rows = $derived.by(() => {
		if (!checks) {
			return [];
		}
		const found = (works: boolean) => (works ? m.check_works() : m.check_missing());
		return [
			{ label: m.check_git(), result: found(checks.git) },
			{
				label: m.check_github(),
				result: checks.github ? m.check_works() : m.check_public_only()
			},
			{ label: m.check_worker(), result: found(checks.worker) },
			...checks.keys.map((key) => {
				const free = 'freeRequests' in key ? key.freeRequests : undefined;
				return {
					label: m.check_key({ provider: key.provider }),
					result: keyLabels[key.result]() + (free ? `. ${m.check_free_left(free)}` : '')
				};
			})
		];
	});

	async function run() {
		checking = true;
		failed = false;
		try {
			const response = await fetch('/api/settings/checks');
			failed = !response.ok;
			if (response.ok) {
				checks = (await response.json()) as ConnectionChecks;
			}
		} catch {
			failed = true;
		} finally {
			checking = false;
		}
	}
</script>

<Panel title={m.checks_title()}>
	<Button onclick={run} disabled={checking}>
		{checking ? m.checks_running() : m.checks_button()}
	</Button>
	<div role="status" class="mt-3">
		{#if failed}
			<p class="font-medium">{m.checks_failed()}</p>
		{/if}
		<ul class="space-y-1">
			{#each rows as { label, result } (label)}
				<li class="wrap-anywhere">{label}: <strong>{result}</strong></li>
			{/each}
		</ul>
	</div>
</Panel>
