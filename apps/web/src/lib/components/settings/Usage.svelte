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
		<ul class="space-y-1">
			{#each today as row (`${row.provider}/${row.model}`)}
				<li class="wrap-anywhere">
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
		<p>{m.usage_none()}</p>
	{/if}
	<p class="mt-2">
		{m.usage_month({
			cost: costFormat.format(monthlyCost),
			limit: costFormat.format(monthlyCostLimit)
		})}
	</p>
	<p class="mt-1 text-sm">{m.usage_reset({ time: resetTime })}</p>
</Panel>
