<script lang="ts">
	import type { ListedModel } from '@pr-review-map/review';
	import Button from '#lib/components/Button.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import TextField from '#lib/components/settings/TextField.svelte';
	import { m } from '#lib/paraglide/messages.js';

	type Props = { models: ListedModel[]; model: string };

	let { models, model = $bindable() }: Props = $props();
	const id = $props.id();

	let search = $state('');
	let category = $state<'all' | 'free' | 'paid'>('all');

	const free = $derived(models.filter(({ isFree }) => isFree === true));
	const paid = $derived(models.filter(({ isFree }) => isFree === false));
	const categories = $derived([
		{ value: 'all' as const, label: m.models_all(), models },
		{ value: 'free' as const, label: m.models_free(), models: free },
		{ value: 'paid' as const, label: m.models_paid(), models: paid }
	]);
	const typed = $derived(search.trim());
	const groups = $derived.by(() => {
		const shown = { all: models, free, paid }[category];
		const found = shown.filter(({ name }) => name.toLowerCase().includes(typed.toLowerCase()));
		return [...Map.groupBy(found, getMaker)];
	});

	// Many lists name models as maker/model
	function getMaker({ name }: ListedModel) {
		return name.slice(0, name.indexOf('/') + 1);
	}

	// Enter would send the form around the list
	function keepOpen(event: KeyboardEvent) {
		if (event.key === 'Enter') {
			event.preventDefault();
		}
	}
</script>

<div class="overflow-hidden rounded-md border border-line bg-surface shadow-2xs">
	<div class="border-b border-line-subtle bg-subtle/60 p-3">
		<TextField
			label={m.setup_search({ count: models.length })}
			type="search"
			required={false}
			bind:value={search}
			onkeydown={keepOpen}
		/>
		{#if free.length + paid.length > 0}
			<div role="group" aria-label={m.models_price()} class="mt-3 flex flex-wrap gap-2">
				{#each categories as { value, label, models: { length } } (value)}
					<button
						type="button"
						aria-pressed={category === value}
						onclick={() => (category = value)}
						class={[
							'inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-md border px-3.5 text-sm font-medium transition-colors duration-150 motion-reduce:transition-none',
							category === value
								? 'border-link bg-surface text-link'
								: 'border-line bg-control text-ink hover:border-line-strong hover:bg-control-hover'
						]}
					>
						{label}
						<span class="text-xs text-muted">{length}</span>
					</button>
				{/each}
			</div>
		{/if}
	</div>
	<div class="max-h-[min(18rem,35dvh)] overflow-y-auto">
		{#each groups as [maker, names] (maker)}
			<fieldset>
				<legend
					class="sticky top-0 z-10 w-full border-b border-line-subtle bg-subtle px-3.5 py-1.5 text-xs font-semibold text-muted"
				>
					{maker.slice(0, -1) || m.setup_other_models()}
				</legend>
				{#each names as { name, isFree } (name)}
					<label
						class="relative flex min-h-11 cursor-pointer items-center justify-between gap-3 px-3.5 py-2 text-sm wrap-anywhere text-ink transition-colors duration-150 hover:bg-subtle has-checked:bg-success-bg has-checked:font-semibold has-checked:text-success has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-link motion-reduce:transition-none"
					>
						<input
							type="radio"
							name="{id}-model"
							value={name}
							aria-label={name}
							bind:group={model}
							class="sr-only"
						/>
						<span class="min-w-0">{name.slice(maker.length)}</span>
						<span class="flex shrink-0 items-center gap-2">
							{#if isFree}
								<span
									class="rounded-full border border-success-line bg-success-bg px-2 py-0.5 text-xs font-semibold text-success"
								>
									{m.models_free()}
								</span>
							{/if}
							{#if name === model}
								<Icon name="check" class="size-4" />
							{/if}
						</span>
					</label>
				{/each}
			</fieldset>
		{:else}
			<div class="flex flex-wrap items-center justify-between gap-3 px-3.5 py-3">
				<p class="text-sm text-muted">{m.setup_no_match()}</p>
				{#if typed}
					<Button type="button" onclick={() => (model = typed)}>
						{m.setup_use_typed({ name: typed })}
					</Button>
				{/if}
			</div>
		{/each}
	</div>
	{#if model}
		<p
			class="border-t border-line-subtle bg-subtle/60 px-3.5 py-2.5 text-sm wrap-anywhere text-muted"
		>
			{m.setup_chosen({ name: model })}
		</p>
	{/if}
</div>
