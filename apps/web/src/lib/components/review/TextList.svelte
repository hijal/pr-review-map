<script lang="ts">
	import { getLocale } from '#lib/paraglide/runtime.js';

	type Props = { title: string; items: string[]; tone?: 'neutral' | 'checked' | 'advice' };

	let { title, items, tone = 'neutral' }: Props = $props();

	const numberFormat = new Intl.NumberFormat(getLocale());

	const badgeStyle: Record<NonNullable<Props['tone']>, string> = {
		neutral: 'border-line bg-subtle text-muted',
		checked: 'border-success-line bg-success-bg text-success',
		advice: 'border-attention-line bg-attention-bg text-attention'
	};
</script>

{#if items.length > 0}
	<div>
		<div class="mb-2.5 flex items-center gap-2">
			<h3 class="text-sm font-semibold text-ink">{title}</h3>
			<span
				class={[
					'inline-flex rounded-full border px-2 py-0.5 text-xs font-medium',
					badgeStyle[tone]
				]}
			>
				{numberFormat.format(items.length)}
			</span>
		</div>
		<ul
			class={[
				'divide-y divide-line-subtle overflow-hidden rounded-md border border-line text-sm leading-relaxed wrap-anywhere text-ink',
				tone === 'advice' ? 'bg-subtle/40' : 'bg-surface'
			]}
		>
			{#each items as item, index (index)}
				<li class="flex items-start gap-2.5 px-4 py-3">
					{#if tone === 'checked'}
						<svg
							viewBox="0 0 16 16"
							aria-hidden="true"
							class="mt-0.5 size-4 shrink-0 fill-current text-success"
						>
							<path
								d="M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z"
							/>
						</svg>
					{:else if tone === 'advice'}
						<svg
							viewBox="0 0 16 16"
							aria-hidden="true"
							class="mt-0.5 size-4 shrink-0 fill-current text-attention"
						>
							<path
								d="M8 1.5c-2.363 0-4 1.69-4 3.75 0 .984.424 1.625.984 2.304l.214.253c.223.264.47.556.673.848.284.411.537.896.621 1.49a.75.75 0 0 1-1.484.211c-.04-.282-.163-.547-.37-.847a8.456 8.456 0 0 0-.542-.68c-.084-.1-.173-.205-.268-.32C3.201 7.75 2.5 6.766 2.5 5.25 2.5 2.31 4.863 0 8 0s5.5 2.31 5.5 5.25c0 1.516-.701 2.5-1.328 3.259-.095.115-.184.22-.268.319-.207.245-.383.453-.541.681-.208.3-.33.565-.37.847a.751.751 0 0 1-1.485-.212c.084-.593.337-1.078.621-1.489.203-.292.45-.584.673-.848.075-.088.147-.173.213-.253.561-.679.985-1.32.985-2.304 0-2.06-1.637-3.75-4-3.75ZM5.75 12h4.5a.75.75 0 0 1 0 1.5h-4.5a.75.75 0 0 1 0-1.5ZM6 15.25a.75.75 0 0 1 .75-.75h2.5a.75.75 0 0 1 0 1.5h-2.5a.75.75 0 0 1-.75-.75Z"
							/>
						</svg>
					{/if}
					<span>{item}</span>
				</li>
			{/each}
		</ul>
	</div>
{/if}
