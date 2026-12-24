import { goto } from '$app/navigation';
import { page } from '$app/state';
import { resolve } from '$app/paths';
import type { ReviewResult } from '@pr-review-map/core';

export function setReviewParams(reviewId: string, changes: Record<string, string>) {
	const params = new URLSearchParams(page.url.search);
	for (const [name, value] of Object.entries(changes)) {
		if (value) {
			params.set(name, value);
		} else {
			params.delete(name);
		}
	}
	return goto(resolve(`reviews/${reviewId}?${params}`), { replace: true, reset: false });
}

export function getChoice<T extends string>(name: string, choices: readonly T[]) {
	const value = page.url.searchParams.get(name);
	return choices.find((choice) => choice === value);
}

export function getTourStep(tour: ReviewResult['tour']): ReviewResult['tour'][number] | undefined {
	return tour[Number(page.url.searchParams.get('step')) - 1];
}
