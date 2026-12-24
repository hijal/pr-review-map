<script lang="ts">
	import Panel from '#lib/components/Panel.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';

	type Props = {
		today: { provider: string; model: string; requests: number; tokens: number; cost: number }[];
		monthlyCost: number;
		monthlyCostLimit: number;
		resetsAt: Date;
	};

	let { today, monthlyCost, monthlyCostLimit, resetsAt }: Props = $props();

	const numberFormat = new Intl.NumberFormat(getLocale());
	const costFormat = new Intl.NumberFormat(getLocale(), {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	});
	const resetTime = $derived(resetsAt.toLocaleTimeString(getLocale(), { timeStyle: 'short' }));
</script>

<Panel title={m.usage_title()}>
	{#if today.length > 0}
		<ul class="divide-y divide-line-subtle rounded-md border border-line bg-subtle/40 text-sm">
			{#each today as row (`${row.provider}/${row.model}`)}
				<li class="px-3.5 py-2.5 wrap-anywhere text-ink">
					{m.usage_row({
						model: `${row.provider}, ${row.model}`,
						requests: numberFormat.format(row.requests),
						tokens: numberFormat.format(row.tokens),
						cost: costFormat.format(row.cost)
					})}
				</li>
			{/each}
		</ul>
	{:else}
		<p class="text-sm text-muted">{m.usage_none()}</p>
	{/if}
	<p class="mt-3 text-sm font-medium text-ink">
		{m.usage_month({
			cost: costFormat.format(monthlyCost),
			limit: costFormat.format(monthlyCostLimit)
		})}
	</p>
	<p class="mt-1 text-xs text-muted">{m.usage_reset({ time: resetTime })}</p>
</Panel>
