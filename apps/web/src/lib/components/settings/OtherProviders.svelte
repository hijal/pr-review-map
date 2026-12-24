<script lang="ts">
	import type { OtherProvider } from '@pr-review-map/core';
	import Button from '#lib/components/Button.svelte';
	import Panel from '#lib/components/Panel.svelte';
	import Checkbox from '#lib/components/settings/Checkbox.svelte';
	import NumberField from '#lib/components/settings/NumberField.svelte';
	import TextField from '#lib/components/settings/TextField.svelte';
	import { m } from '#lib/paraglide/messages.js';

	let { providers = $bindable() }: { providers: OtherProvider[] } = $props();

	function add() {
		providers.push({
			id: '',
			baseUrl: '',
			keyName: '',
			requestsPerMinute: 20,
			requestsPerDay: 50,
			allowPrivate: false
		});
	}
</script>

<Panel title={m.others_title()}>
	<p class="text-sm text-ink">{m.others_help()}</p>
	<p class="mt-1 text-xs text-muted">{m.other_hint()}</p>
	{#each providers as provider, index (index)}
		<div class="mt-4 grid gap-4 rounded-md border border-line bg-subtle/40 p-4 sm:grid-cols-2">
			<TextField
				label={m.other_id()}
				pattern="[a-z0-9][a-z0-9\-]*"
				maxlength={50}
				bind:value={provider.id}
			/>
			<TextField
				label={m.other_url()}
				type="url"
				pattern="https://.+"
				maxlength={500}
				bind:value={provider.baseUrl}
			/>
			<TextField
				label={m.other_key()}
				pattern="[A-Z][A-Z0-9_]*_API_KEY"
				maxlength={99}
				bind:value={provider.keyName}
			/>
			<NumberField label={m.limit_per_minute()} required bind:value={provider.requestsPerMinute} />
			<NumberField label={m.limit_per_day()} required bind:value={provider.requestsPerDay} />
			<Checkbox label={m.other_private()} bind:checked={provider.allowPrivate} />
			<div>
				<Button type="button" variant="danger" onclick={() => providers.splice(index, 1)}>
					{m.other_remove({ name: provider.id })}
				</Button>
			</div>
		</div>
	{/each}
	<div class="mt-4">
		<Button type="button" onclick={add}>{m.other_add()}</Button>
	</div>
</Panel>
