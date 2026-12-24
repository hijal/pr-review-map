<script lang="ts">
	import type { ReviewResult } from '@pr-review-map/core';
	import { untrack } from 'svelte';
	import Button from '#lib/components/Button.svelte';
	import Panel from '#lib/components/Panel.svelte';
	import Select from '#lib/components/Select.svelte';
	import { Narrator } from '#lib/narrator.svelte.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { getTourStep, setReviewParams } from '#lib/url-params.ts';

	const SPEEDS = ['0.75', '1', '1.25', '1.5', '2'];

	let { reviewId, review }: { reviewId: string; review: ReviewResult } = $props();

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
	<div
		aria-live={playing ? 'off' : 'polite'}
		class="rounded-md border border-line-subtle bg-subtle/50 p-4 wrap-anywhere"
	>
		<p
			class="inline-flex items-center rounded-full border border-line bg-surface px-2.5 py-0.5 text-xs font-medium text-muted"
		>
			{m.tour_step({ step: index + 1, total: tour.length })}
		</p>
		<h3 class="mt-2.5 text-base font-semibold text-ink">{step.title}</h3>
		<p class="mt-2 text-sm leading-relaxed text-ink">{step.narration}</p>
		{#if boxes.length > 0}
			<p class="mt-3 text-xs text-muted">{m.tour_boxes({ boxes: boxes.join(', ') })}</p>
		{/if}
	</div>

	<div class="mt-4 flex flex-wrap items-end gap-2.5">
		<Button variant={playing ? 'default' : 'primary'} onclick={playing ? pause : play}>
			{playing ? m.tour_pause() : m.tour_play()}
		</Button>
		<Button onclick={() => goTo(index - 1)} disabled={index === 0}>{m.tour_back()}</Button>
		<Button onclick={() => goTo(index + 1)} disabled={index === tour.length - 1}>
			{m.tour_next()}
		</Button>
		<Select
			label={m.tour_speed()}
			value={speed}
			options={SPEEDS.map((value) => ({ value, label: `${value}×` }))}
			onchange={changeSpeed}
		/>
	</div>
	{#if ready && !narrator.voice}
		<p class="mt-3 text-xs text-muted">{m.tour_no_voice()}</p>
	{/if}
</Panel>
