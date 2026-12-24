<script lang="ts">
	import type { OtherProvider } from '@pr-review-map/core';
	import Button from '#lib/components/Button.svelte';
	import Panel from '#lib/components/Panel.svelte';
	import Checkbox from '#lib/components/settings/Checkbox.svelte';
	import NumberField from '#lib/components/settings/NumberField.svelte';
	import TextField from '#lib/components/settings/TextField.svelte';
	import { m } from '#lib/paraglide/messages.js';

	type Props = {
		sectionId?: string;
		spaced?: boolean;
		providers: OtherProvider[];
	};

	let { sectionId, spaced = true, providers = $bindable() }: Props = $props();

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

<Panel title={m.others_title()} description={m.others_help()} {sectionId} {spaced}>
	<p class="text-xs text-muted">{m.other_hint()}</p>
	{#each providers as provider, index (index)}
		<div class="animate-reveal mt-4 overflow-hidden rounded-lg border border-line bg-subtle/40">
			<div
				class="flex flex-wrap items-center justify-between gap-2 border-b border-line-subtle bg-subtle/80 px-4 py-2.5"
			>
				<span class="font-mono text-xs font-semibold text-ink">
					{provider.id || `#${index + 1}`}
				</span>
				<Button type="button" variant="danger" onclick={() => providers.splice(index, 1)}>
					{m.other_remove({ name: provider.id })}
				</Button>
			</div>
			<div class="grid gap-4 p-4 sm:grid-cols-2">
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
				<NumberField
					label={m.limit_per_minute()}
					required
					bind:value={provider.requestsPerMinute}
				/>
				<NumberField label={m.limit_per_day()} required bind:value={provider.requestsPerDay} />
				<div class="sm:col-span-2">
					<Checkbox label={m.other_private()} bind:checked={provider.allowPrivate} />
				</div>
			</div>
		</div>
	{/each}
	<div class="mt-4">
		<Button type="button" onclick={add}>
			<svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" class="size-4 text-muted">
				<path
					d="M7.75 2a.75.75 0 0 1 .75.75V7h4.25a.75.75 0 0 1 0 1.5H8.5v4.25a.75.75 0 0 1-1.5 0V8.5H2.75a.75.75 0 0 1 0-1.5H7V2.75A.75.75 0 0 1 7.75 2Z"
				/>
			</svg>
			{m.other_add()}
		</Button>
	</div>
</Panel>
