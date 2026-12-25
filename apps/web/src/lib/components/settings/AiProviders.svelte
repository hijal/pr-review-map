<script lang="ts">
	import type { AiSetup } from '@pr-review-map/core';
	import { invalidateAll } from '$app/navigation';
	import Button from '#lib/components/Button.svelte';
	import ConfirmModal from '#lib/components/ConfirmModal.svelte';
	import Panel from '#lib/components/Panel.svelte';
	import SetupModal from '#lib/components/SetupModal.svelte';
	import EditProviderModal from '#lib/components/settings/EditProviderModal.svelte';
	import { m } from '#lib/paraglide/messages.js';

	type Props = {
		sectionId?: string;
		spaced?: boolean;
		providers: AiSetup[];
		activeProvider: string | null;
		testRequests: number;
	};

	let { sectionId, spaced = true, providers, activeProvider, testRequests }: Props = $props();

	let isAdding = $state(false);
	let edited = $state<AiSetup>();
	let removed = $state<AiSetup>();
	let busy = $state(false);
	let problem = $state('');

	async function send(url: string, options: RequestInit) {
		busy = true;
		problem = '';
		try {
			const response = await fetch(url, options);
			if (!response.ok) {
				problem = m.ai_change_failed();
			}
			await invalidateAll();
		} catch {
			problem = m.settings_failed();
		} finally {
			busy = false;
		}
	}

	function activate({ provider }: AiSetup) {
		return send('/api/settings/ai', {
			method: 'PATCH',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ activeProvider: provider })
		});
	}

	function finishRemoving({ provider }: AiSetup, isConfirmed: boolean) {
		removed = undefined;
		if (isConfirmed) {
			void send(`/api/settings/ai/${provider}`, { method: 'DELETE' });
		}
	}

	function finishSaving(isSaved: boolean) {
		isAdding = false;
		edited = undefined;
		if (isSaved) {
			problem = '';
			void invalidateAll();
		}
	}
</script>

<Panel title={m.ai_title()} description={m.ai_help()} {sectionId} {spaced}>
	{#if providers.length === 0}
		<p class="mb-3 text-sm text-muted">{m.ai_none()}</p>
	{:else}
		<ul class="mb-4 divide-y divide-line-subtle rounded-lg border border-line">
			{#each providers as ai (ai.provider)}
				{const isActive = $derived(ai.provider === activeProvider)}
				<li class="flex flex-wrap items-center justify-between gap-3 px-3.5 py-3">
					<div class="min-w-0 flex-1 basis-56">
						<p class="flex flex-wrap items-center gap-2 text-sm font-medium wrap-anywhere text-ink">
							{ai.provider}
							{#if isActive}
								<span
									class="inline-flex items-center rounded-full border border-success-line bg-success-bg px-2.5 py-0.5 text-xs font-semibold text-success"
								>
									{m.ai_active()}
								</span>
							{/if}
						</p>
						<p class="mt-0.5 text-xs wrap-anywhere text-muted">{ai.model}</p>
					</div>
					<div class="flex flex-wrap gap-2">
						{#if !isActive}
							<Button
								aria-label={m.ai_use_name({ provider: ai.provider })}
								disabled={busy}
								onclick={() => activate(ai)}
							>
								{m.ai_use()}
							</Button>
						{/if}
						<Button
							aria-label={m.ai_edit_title({ provider: ai.provider })}
							disabled={busy}
							onclick={() => (edited = ai)}
						>
							{m.ai_edit()}
						</Button>
						<Button
							variant="danger"
							aria-label={m.ai_remove_name({ provider: ai.provider })}
							disabled={busy || (isActive && providers.length > 1)}
							onclick={() => (removed = ai)}
						>
							{m.ai_remove()}
						</Button>
					</div>
				</li>
			{/each}
		</ul>
	{/if}
	<Button
		variant={providers.length === 0 ? 'primary' : 'default'}
		onclick={() => (isAdding = true)}
	>
		{m.ai_add()}
	</Button>
	{#if providers.length > 1}
		<p class="mt-2.5 text-xs text-muted">{m.ai_active_help()}</p>
	{/if}
	{#if problem}
		<p role="alert" class="animate-reveal mt-3 text-sm font-medium text-accent">{problem}</p>
	{/if}
</Panel>

{#if isAdding}
	<SetupModal saveLabel={m.ai_save()} onclose={finishSaving} />
{/if}
{#if edited}
	<EditProviderModal provider={edited} {testRequests} onclose={finishSaving} />
{/if}
{#if removed}
	{const ai = $derived(removed)}
	<ConfirmModal
		title={m.ai_remove_title({ provider: ai.provider })}
		text={m.ai_remove_confirm()}
		confirmLabel={m.ai_remove()}
		onclose={(isConfirmed: boolean) => finishRemoving(ai, isConfirmed)}
	/>
{/if}
