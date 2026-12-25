<script lang="ts">
	import Panel from '#lib/components/Panel.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';

	type Props = {
		sectionId?: string;
		spaced?: boolean;
		today: {
			provider: string;
			model: string;
			requests: number;
			tokens: number;
			cost: number | null;
		}[];
		monthlyCost: number;
		hasUnknownCost: boolean;
		monthlyCostLimit: number;
		resetsAt: Date;
	};

	let {
		sectionId,
		spaced = true,
		today,
		monthlyCost,
		hasUnknownCost,
		monthlyCostLimit,
		resetsAt
	}: Props = $props();

	const numberFormat = new Intl.NumberFormat(getLocale());
	const costFormat = new Intl.NumberFormat(getLocale(), {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	});
	const resetTime = $derived(resetsAt.toLocaleTimeString(getLocale(), { timeStyle: 'short' }));
	const costRatio = $derived(monthlyCostLimit > 0 ? monthlyCost / monthlyCostLimit : 0);
	const meterTone = $derived(
		costRatio >= 1 ? 'usage-meter-over' : costRatio >= 0.8 ? 'usage-meter-high' : ''
	);
</script>

<Panel title={m.usage_title()} {sectionId} {spaced}>
	<div class="rounded-lg border border-line-subtle bg-subtle/50 p-3.5">
		<div class="flex flex-wrap items-baseline justify-between gap-2">
			<p class="text-sm font-semibold text-ink tabular-nums">
				{m.usage_month({
					cost: costFormat.format(monthlyCost),
					limit: costFormat.format(monthlyCostLimit)
				})}
			</p>
			<p class="text-xs text-muted">{m.usage_reset({ time: resetTime })}</p>
		</div>
		{#if monthlyCostLimit > 0}
			<progress
				class={['usage-meter mt-2.5 block h-2 w-full', meterTone]}
				value={Math.min(monthlyCost, monthlyCostLimit)}
				max={monthlyCostLimit}
				aria-label={m.usage_title()}
			></progress>
		{/if}
		{#if hasUnknownCost}
			<p class="mt-2.5 text-xs text-muted">{m.usage_cost_unknown()}</p>
		{/if}
	</div>

	<div class="mt-4">
		{#if today.length > 0}
			<ul
				class="divide-y divide-line-subtle overflow-hidden rounded-lg border border-line bg-surface text-sm"
			>
				{#each today as row (`${row.provider}/${row.model}`)}
					<li class="px-3.5 py-2.5 wrap-anywhere text-ink tabular-nums">
						{m.usage_row({
							model: `${row.provider}, ${row.model}`,
							requests: numberFormat.format(row.requests),
							tokens: numberFormat.format(row.tokens),
							cost: row.cost === null ? m.usage_row_unknown() : `$${costFormat.format(row.cost)}`
						})}
					</li>
				{/each}
			</ul>
		{:else}
			<p class="text-sm text-muted">{m.usage_none()}</p>
		{/if}
	</div>
</Panel>
