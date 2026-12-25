<script lang="ts">
	import type { ReviewResult, ReviewState, ReviewStatePatch } from '@pr-review-map/core';
	import Files from '#lib/components/review/Files.svelte';
	import Findings from '#lib/components/review/Findings.svelte';
	import Gaps from '#lib/components/review/Gaps.svelte';
	import Notes from '#lib/components/review/Notes.svelte';
	import ReviewMap from '#lib/components/review/ReviewMap.svelte';
	import Security from '#lib/components/review/Security.svelte';
	import Tests from '#lib/components/review/Tests.svelte';
	import Tour from '#lib/components/review/Tour.svelte';
	import Verdict from '#lib/components/review/Verdict.svelte';
	import type { ReviewCode } from '#lib/code-tokens.ts';
	import { fileButtonId } from '#lib/file-button-id.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { setReviewParams } from '#lib/url-params.ts';
	import { tick } from 'svelte';
	import { scrollToElement, scrollToY } from '#lib/smooth-scroll.ts';

	// Without a state nothing can be saved, so the review is read-only
	type Props = { reviewId: string; review: ReviewResult; code: ReviewCode; state?: ReviewState };

	let { reviewId, review, code, state: savedState }: Props = $props();

	let progress = $derived(savedState ?? { filesRead: [], dismissed: [], notes: '' });
	// Kept apart so that ticking a file doesn't reset an unsaved note
	const savedNotes = $derived(progress.notes);
	let saveFailed = $state(false);

	async function save(patch: ReviewStatePatch) {
		try {
			const response = await fetch(`/api/reviews/${reviewId}/state`, {
				method: 'PATCH',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(patch)
			});
			saveFailed = !response.ok;
		} catch {
			saveFailed = true;
		}
		return !saveFailed;
	}

	async function markRead(path: string, read: boolean) {
		progress = { ...progress, filesRead: toggle(progress.filesRead, path, read) };
		if (!(await save({ filesRead: { [path]: read } }))) {
			progress = { ...progress, filesRead: toggle(progress.filesRead, path, !read) };
		}
	}

	async function dismiss(id: string, dismissed: boolean) {
		progress = { ...progress, dismissed: toggle(progress.dismissed, id, dismissed) };
		if (!(await save({ dismissed: { [id]: dismissed } }))) {
			progress = { ...progress, dismissed: toggle(progress.dismissed, id, !dismissed) };
		}
	}

	function toggle(items: string[], item: string, included: boolean) {
		const others = items.filter((other) => other !== item);
		return included ? [...others, item] : others;
	}

	type JumpOrigin = 'map' | 'finding';
	type JumpReturn = {
		path: string;
		origin: JumpOrigin;
		scrollY: number;
		trigger: HTMLElement | null;
	};

	let arrivedFile = $state('');
	let jumpReturn = $state<JumpReturn>();

	async function showFile(path: string, origin: JumpOrigin) {
		const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
		const scrollY = window.scrollY;
		arrivedFile = '';
		jumpReturn = { path, origin, scrollY, trigger };
		await setReviewParams(reviewId, { file: path });
		await tick();
		const target = document.getElementById(fileButtonId(path));
		if (!target) {
			return;
		}
		target.focus({ preventScroll: true });
		scrollToElement(target, () => {
			arrivedFile = path;
		});
	}

	function returnToOrigin() {
		if (!jumpReturn) {
			return;
		}
		const { scrollY, trigger } = jumpReturn;
		jumpReturn = undefined;
		scrollToY(scrollY, () => {
			if (trigger?.isConnected) {
				trigger.focus({ preventScroll: true });
			}
		});
	}
</script>

{#if saveFailed}
	<p
		role="alert"
		class="sticky top-2 z-10 mt-4 rounded-md border border-accent-line bg-accent-bg px-4 py-3 text-sm font-medium text-accent shadow-xs sm:top-14"
	>
		{m.save_failed()}
	</p>
{/if}

<Verdict verdict={review.verdict} totals={review.totals} />
{#if review.nodes.length > 0}
	<ReviewMap {reviewId} {review} onselectfile={(path: string) => showFile(path, 'map')} />
{/if}
{#if review.tour.length > 0}
	<Tour {reviewId} {review} />
{/if}
<Findings
	{reviewId}
	pr={review.pr}
	files={review.files}
	findings={review.findings}
	dropped={review.dropped}
	{code}
	dismissed={progress.dismissed}
	onselectfile={(path: string) => showFile(path, 'finding')}
	ondismiss={savedState && dismiss}
/>
<Security security={review.security} />
<Gaps gaps={review.gaps} />
<Tests tests={review.tests} />
<Files
	{reviewId}
	pr={review.pr}
	files={review.files}
	findings={review.findings}
	filesRead={progress.filesRead}
	highlightedFile={arrivedFile}
	onhighlightend={() => (arrivedFile = '')}
	returnFile={jumpReturn?.path}
	returnOrigin={jumpReturn?.origin}
	onreturn={returnToOrigin}
	onread={savedState && markRead}
/>
{#if savedState}
	<Notes notes={savedNotes} onsave={(notes: string) => save({ notes })} />
{/if}
