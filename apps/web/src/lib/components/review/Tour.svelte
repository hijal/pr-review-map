<script lang="ts">
	import type { ReviewResult } from '@pr-review-map/core';
	import { untrack } from 'svelte';
	import Button from '#lib/components/Button.svelte';
	import Panel from '#lib/components/Panel.svelte';
	import { Narrator } from '#lib/narrator.svelte.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { getTourStep, setReviewParams } from '#lib/url-params.ts';

	const SPEEDS = ['0.75', '1', '1.25', '1.5', '2'];

	let { reviewId, review }: { reviewId: string; review: ReviewResult } = $props();
	const speedId = $props.id();

	const numberFormat = new Intl.NumberFormat(getLocale());
	const tour = $derived(review.tour);
	const step = $derived(getTourStep(tour) ?? tour[0]);
	const index = $derived(tour.indexOf(step));
	const boxes = $derived(
		review.nodes.filter((node) => step.nodes.includes(node.id)).map((node) => node.label)
	);

	const narrator = new Narrator(untrack(() => review.language));
	let ready = $state(false);
	let playing = $state(false);
	let finished = $state(false);
	let speed = $state('1');

	$effect(() => {
		ready = true;
		return narrator.watchVoices();
	});

	async function goTo(nextIndex: number) {
		finished = false;
		narrator.stop();
		await setReviewParams(reviewId, { step: String(nextIndex + 1), node: '' });
		if (playing) {
			narrate();
		}
	}

	function narrate() {
		narrator.narrate(step.narration, Number(speed), () => {
			if (index < tour.length - 1) {
				void goTo(index + 1);
			} else {
				playing = false;
				finished = true;
			}
		});
	}

	async function play() {
		playing = true;
		await goTo(finished ? 0 : index);
	}

	function pause() {
		playing = false;
		narrator.stop();
	}

	function changeSpeed(value: string) {
		speed = value;
		if (playing) {
			narrate();
		}
	}
</script>

<Panel title={m.tour_title()}>
	<div class="overflow-hidden rounded-lg border border-line bg-surface">
		<div class="border-b border-line-subtle bg-subtle/60 px-4 py-3">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<span
					class="inline-flex items-center rounded-full border border-line bg-surface px-2.5 py-0.5 text-xs font-semibold text-ink"
				>
					{m.tour_step({ step: index + 1, total: tour.length })}
				</span>
				<ol class="flex flex-wrap items-center gap-1">
					{#each tour as item, stepIndex (stepIndex)}
						<li>
							<button
								type="button"
								aria-label="{m.tour_step({
									step: stepIndex + 1,
									total: tour.length
								})}: {item.title}"
								aria-current={stepIndex === index ? 'step' : undefined}
								onclick={() => goTo(stepIndex)}
								class={[
									'inline-flex size-11 cursor-pointer items-center justify-center rounded-md border font-mono text-xs font-semibold transition-colors motion-reduce:transition-none',
									stepIndex === index
										? 'border-accent bg-accent-bg text-accent'
										: stepIndex < index
											? 'border-line bg-surface text-ink hover:border-line-strong hover:bg-subtle'
											: 'border-line-subtle bg-surface/60 text-muted hover:border-line-strong hover:text-ink'
								]}
							>
								{numberFormat.format(stepIndex + 1)}
							</button>
						</li>
					{/each}
				</ol>
			</div>
			<div class="mt-2.5 overflow-hidden rounded-full bg-line-subtle">
				<svg
					viewBox="0 0 {tour.length} 1"
					preserveAspectRatio="none"
					aria-hidden="true"
					class="block h-1 w-full"
				>
					<rect x="0" width={index + 1} height="1" class="fill-primary" />
				</svg>
			</div>
		</div>

		<div aria-live={playing ? 'off' : 'polite'} class="p-4 wrap-anywhere sm:p-5">
			<h3 class="text-base font-semibold tracking-tight text-ink">{step.title}</h3>
			<p class="mt-2 text-sm leading-relaxed text-ink">{step.narration}</p>
			{#if boxes.length > 0}
				<div class="mt-4 flex flex-wrap items-center gap-1.5 border-t border-line-subtle pt-3">
					<svg
						viewBox="0 0 16 16"
						aria-hidden="true"
						class="size-3.5 shrink-0 fill-current text-muted"
					>
						<path
							d="M1.75 1h12.5c.966 0 1.75.784 1.75 1.75v10.5A1.75 1.75 0 0 1 14.25 15H1.75A1.75 1.75 0 0 1 0 13.25V2.75C0 1.784.784 1 1.75 1ZM1.5 2.75v10.5c0 .138.112.25.25.25h12.5a.25.25 0 0 0 .25-.25V2.75a.25.25 0 0 0-.25-.25H1.75a.25.25 0 0 0-.25.25ZM4 5.75A.75.75 0 0 1 4.75 5h6.5a.75.75 0 0 1 0 1.5h-6.5A.75.75 0 0 1 4 5.75Zm0 4A.75.75 0 0 1 4.75 9h4.5a.75.75 0 0 1 0 1.5h-4.5A.75.75 0 0 1 4 9.75Z"
						/>
					</svg>
					<span class="sr-only">{m.tour_boxes({ boxes: boxes.join(', ') })}</span>
					{#each boxes as box, boxIndex (boxIndex)}
						<span
							aria-hidden="true"
							class="inline-flex rounded-md border border-line bg-subtle px-2 py-0.5 text-xs font-semibold text-ink"
						>
							{box}
						</span>
					{/each}
				</div>
			{/if}
		</div>

		<div
			class="flex flex-wrap items-center justify-between gap-3 border-t border-line-subtle bg-subtle/50 px-4 py-3"
		>
			<div class="flex flex-wrap items-center gap-2">
				<Button variant={playing ? 'default' : 'primary'} onclick={playing ? pause : play}>
					{#if playing}
						<svg viewBox="0 0 16 16" aria-hidden="true" class="size-3.5 fill-current">
							<path
								d="M4.5 2.5A1.5 1.5 0 0 1 6 4v8a1.5 1.5 0 0 1-3 0V4a1.5 1.5 0 0 1 1.5-1.5Zm7 0A1.5 1.5 0 0 1 13 4v8a1.5 1.5 0 0 1-3 0V4a1.5 1.5 0 0 1 1.5-1.5Z"
							/>
						</svg>
						{m.tour_pause()}
					{:else}
						<svg viewBox="0 0 16 16" aria-hidden="true" class="size-3.5 fill-current">
							<path
								d="M4.018 14 14.41 8.196a.75.75 0 0 0 0-1.31L4.018 1.08A.75.75 0 0 0 3 1.736v11.61a.75.75 0 0 0 1.018.654Z"
							/>
						</svg>
						{m.tour_play()}
					{/if}
				</Button>
				<Button onclick={() => goTo(index - 1)} disabled={index === 0}>
					<svg viewBox="0 0 16 16" aria-hidden="true" class="size-3.5 fill-current">
						<path
							d="M9.78 12.78a.75.75 0 0 1-1.06 0L4.47 8.53a.75.75 0 0 1 0-1.06l4.25-4.25a.751.751 0 0 1 1.042.018.751.751 0 0 1 .018 1.042L6.06 8l3.72 3.72a.75.75 0 0 1 0 1.06Z"
						/>
					</svg>
					{m.tour_back()}
				</Button>
				<Button onclick={() => goTo(index + 1)} disabled={index === tour.length - 1}>
					{m.tour_next()}
					<svg viewBox="0 0 16 16" aria-hidden="true" class="size-3.5 fill-current">
						<path
							d="M6.22 3.22a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042L9.94 8 6.22 4.28a.75.75 0 0 1 0-1.06Z"
						/>
					</svg>
				</Button>
			</div>

			<div class="flex items-center gap-2">
				<label for={speedId} class="text-xs font-medium text-muted">{m.tour_speed()}</label>
				<select
					id={speedId}
					value={speed}
					onchange={(event) => changeSpeed(event.currentTarget.value)}
					class="min-h-11 rounded-md border border-line bg-control px-3 text-sm font-medium text-ink shadow-2xs transition-colors hover:border-line-strong hover:bg-control-hover motion-reduce:transition-none"
				>
					{#each SPEEDS as value (value)}
						<option {value}>{value}×</option>
					{/each}
				</select>
			</div>
		</div>
	</div>

	{#if ready && !narrator.voice}
		<p class="mt-3 flex items-center gap-1.5 text-xs text-muted">
			<svg viewBox="0 0 16 16" aria-hidden="true" class="size-3.5 shrink-0 fill-current">
				<path
					d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8Zm8-6.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM6.5 7.75A.75.75 0 0 1 7.25 7h1a.75.75 0 0 1 .75.75v2.75h.25a.75.75 0 0 1 0 1.5h-2a.75.75 0 0 1 0-1.5h.25v-2h-.25a.75.75 0 0 1-.75-.75ZM8 6a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"
				/>
			</svg>
			<span>{m.tour_no_voice()}</span>
		</p>
	{/if}
</Panel>
