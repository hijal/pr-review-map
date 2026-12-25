<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import Panel from '#lib/components/Panel.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { ConnectionChecks, ProviderCheck } from '#lib/settings-api.ts';

	type Props = { sectionId?: string; spaced?: boolean };
	type Tone = 'ok' | 'warn' | 'bad';

	let { sectionId, spaced = true }: Props = $props();

	const toneStyles: Record<Tone, { badge: string; dot: string }> = {
		ok: { badge: 'border-success-line bg-success-bg text-success', dot: 'bg-success' },
		warn: { badge: 'border-attention-line bg-attention-bg text-attention', dot: 'bg-attention' },
		bad: { badge: 'border-accent-line bg-accent-bg text-accent', dot: 'bg-accent' }
	};

	let checks = $state<ConnectionChecks>();
	let checking = $state(false);
	let failed = $state(false);

	const rows = $derived.by((): { label: string; result: string; tone: Tone }[] => {
		if (!checks) {
			return [];
		}
		const found = (works: boolean) => (works ? m.check_works() : m.check_missing());
		return [
			{
				label: m.check_git(),
				result: found(checks.git),
				tone: checks.git ? 'ok' : 'bad'
			},
			{
				label: m.check_github(),
				result: checks.github ? m.check_works() : m.check_public_only(),
				tone: checks.github ? 'ok' : 'warn'
			},
			{
				label: m.check_worker(),
				result: found(checks.worker),
				tone: checks.worker ? 'ok' : 'bad'
			},
			...(checks.providers.length > 0
				? checks.providers.map(getProviderRow)
				: [{ label: m.ai_title(), result: m.ai_none(), tone: 'warn' as const }])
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

	function getProviderRow({ provider, keyName, result }: ProviderCheck): {
		label: string;
		result: string;
		tone: Tone;
	} {
		const labels: Record<typeof result, () => string> = {
			works: m.check_works,
			'missing-key': () => m.key_missing({ name: keyName }),
			refused: m.check_refused,
			failed: m.check_unreachable
		};
		return {
			label: m.check_key({ provider }),
			result: labels[result](),
			tone: result === 'works' ? 'ok' : 'bad'
		};
	}
</script>

<Panel title={m.checks_title()} {sectionId} {spaced}>
	<Button onclick={run} disabled={checking}>
		<svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" class="size-4 text-muted">
			<path
				d="M1.705 8.005a.75.75 0 0 1 .834.656 5.5 5.5 0 0 0 9.592 2.97l-1.204-1.204a.25.25 0 0 1 .177-.427h3.646a.25.25 0 0 1 .25.25v3.646a.25.25 0 0 1-.427.177l-1.38-1.38A7.002 7.002 0 0 1 1.05 8.84a.75.75 0 0 1 .656-.834ZM8 2.5a5.487 5.487 0 0 0-4.131 1.869l1.204 1.204A.25.25 0 0 1 4.896 6H1.25A.25.25 0 0 1 1 5.75V2.104a.25.25 0 0 1 .427-.177l1.38 1.38A7.002 7.002 0 0 1 14.95 7.16a.75.75 0 0 1-1.49.178A5.5 5.5 0 0 0 8 2.5Z"
			/>
		</svg>
		{checking ? m.checks_running() : m.checks_button()}
	</Button>
	<div role="status" class={failed || rows.length > 0 ? 'mt-4' : ''}>
		{#if failed}
			<p
				class="animate-reveal rounded-md border border-accent-line bg-accent-bg px-3.5 py-2.5 text-sm font-medium text-accent"
			>
				{m.checks_failed()}
			</p>
		{/if}
		{#if rows.length > 0}
			<ul
				class="animate-reveal divide-y divide-line-subtle overflow-hidden rounded-lg border border-line bg-subtle/40 text-sm"
			>
				{#each rows as { label, result, tone } (label)}
					{const style = $derived(toneStyles[tone])}
					<li class="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 wrap-anywhere">
						<span class="font-medium text-ink">{label}</span>
						<span
							class={[
								'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
								style.badge
							]}
						>
							<span aria-hidden="true" class={['size-1.5 shrink-0 rounded-full', style.dot]}></span>
							{result}
						</span>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</Panel>
