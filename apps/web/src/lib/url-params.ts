import { goto } from '$app/navigation';
import { page } from '$app/state';
import { resolve } from '$app/paths';

export function setReviewParam(reviewId: string, name: string, value: string) {
	const params = new URLSearchParams(page.url.search);
	if (value) {
		params.set(name, value);
	} else {
		params.delete(name);
	}
	return goto(resolve(`reviews/${reviewId}?${params}`), { replace: true, reset: false });
}

export function getChoice<T extends string>(name: string, choices: readonly T[]) {
	const value = page.url.searchParams.get(name);
	return choices.find((choice) => choice === value);
}
