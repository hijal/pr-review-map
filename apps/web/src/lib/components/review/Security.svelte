<script lang="ts">
	import type { ReviewResult } from '@pr-review-map/core';
	import Panel from '#lib/components/Panel.svelte';
	import TextList from '#lib/components/review/TextList.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { reachLabels } from '#lib/review-labels.ts';
	import Icon from '#lib/components/Icon.svelte';

	type Area = ReviewResult['security']['reaches'][number]['area'];

	let { security }: Pick<ReviewResult, 'security'> = $props();

	const numberFormat = new Intl.NumberFormat(getLocale());
	const empty = $derived(
		security.reaches.length + security.checked.length + security.advice.length === 0
	);

	const areaStyle: Record<Area, string> = {
		internet: 'border-link-line bg-link-bg text-link',
		secrets: 'border-accent-line bg-accent-bg text-accent',
		programs: 'border-accent-line bg-accent-bg text-accent',
		files: 'border-attention-line bg-attention-bg text-attention',
		'sent-out': 'border-attention-line bg-attention-bg text-attention'
	};
</script>

<Panel title={m.security_title()}>
	{#if empty}
		<p class="text-sm text-muted">{m.security_none()}</p>
	{:else}
		<div class="space-y-5">
			{#if security.reaches.length > 0}
				<div>
					<div class="mb-2.5 flex items-center gap-2">
						<h3 class="text-sm font-semibold text-ink">{m.security_reaches()}</h3>
						<span
							class="inline-flex rounded-full border border-line bg-subtle px-2 py-0.5 text-xs font-medium text-muted"
						>
							{numberFormat.format(security.reaches.length)}
						</span>
					</div>
					<dl class="grid gap-3 wrap-anywhere sm:grid-cols-2">
						{#each security.reaches as reach, index (index)}
							<div class="rounded-md border border-line bg-surface p-3.5 shadow-2xs">
								<dt
									class={[
										'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
										areaStyle[reach.area]
									]}
								>
									{#if reach.area === 'internet'}
										<svg viewBox="0 0 16 16" aria-hidden="true" class="size-3.5 fill-current">
											<path
												d="M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0ZM5.78 8.75a9.64 9.64 0 0 0 1.363 4.177c.255.426.542.832.857 1.215.245-.296.551-.705.857-1.215A9.64 9.64 0 0 0 10.22 8.75Zm4.44-1.5a9.64 9.64 0 0 0-1.363-4.177c-.307-.51-.612-.919-.857-1.215a9.927 9.927 0 0 0-.857 1.215A9.64 9.64 0 0 0 5.78 7.25Zm-5.944 1.5H1.543a6.507 6.507 0 0 0 4.666 5.5c-.123-.181-.24-.365-.352-.552-.715-1.192-1.437-2.874-1.581-4.948Zm-2.733-1.5h2.733c.144-2.074.866-3.756 1.58-4.948.12-.197.237-.381.353-.552a6.507 6.507 0 0 0-4.666 5.5Zm10.181 1.5c-.144 2.074-.866 3.756-1.58 4.948-.12.197-.237.381-.353.552a6.507 6.507 0 0 0 4.666-5.5Zm2.733-1.5a6.507 6.507 0 0 0-4.666-5.5c.123.181.24.365.353.552.714 1.192 1.436 2.874 1.58 4.948Z"
											/>
										</svg>
									{:else if reach.area === 'secrets'}
										<Icon name="lock" class="size-3.5" />
									{:else if reach.area === 'programs'}
										<svg viewBox="0 0 16 16" aria-hidden="true" class="size-3.5 fill-current">
											<path
												d="M0 2.75C0 1.784.784 1 1.75 1h12.5c.966 0 1.75.784 1.75 1.75v10.5A1.75 1.75 0 0 1 14.25 15H1.75A1.75 1.75 0 0 1 0 13.25Zm1.75-.25a.25.25 0 0 0-.25.25v10.5c0 .138.112.25.25.25h12.5a.25.25 0 0 0 .25-.25V2.75a.25.25 0 0 0-.25-.25ZM7.25 8a.749.749 0 0 1-.22.53l-2.25 2.25a.749.749 0 0 1-1.275-.326.749.749 0 0 1 .215-.734L5.44 8 3.72 6.28a.749.749 0 0 1 .326-1.275.749.749 0 0 1 .734.215l2.25 2.25c.141.14.22.331.22.53Zm1.5 1.5h3a.75.75 0 0 1 0 1.5h-3a.75.75 0 0 1 0-1.5Z"
											/>
										</svg>
									{:else if reach.area === 'files'}
										<Icon name="file" class="size-3.5" />
									{:else}
										<Icon name="external-link" class="size-3.5" />
									{/if}
									{reachLabels[reach.area]()}
								</dt>
								<dd class="mt-2 text-sm leading-relaxed text-ink">{reach.detail}</dd>
							</div>
						{/each}
					</dl>
				</div>
			{/if}
			<TextList title={m.security_checked()} items={security.checked} tone="checked" />
			<TextList title={m.security_advice()} items={security.advice} tone="advice" />
		</div>
	{/if}
</Panel>
