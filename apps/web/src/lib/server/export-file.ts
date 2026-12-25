const UNSAFE_CHARS = /[^a-zA-Z0-9_-]+/g;
const MAX_BASE_LENGTH = 80;

export function exportFileName({ repo, number }: { repo: string; number: number | null }) {
	const cleaned = repo
		.replace(UNSAFE_CHARS, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, MAX_BASE_LENGTH);
	const base = cleaned || 'review';
	const suffix = number === null ? '' : `-pr-${number}`;
	return `${base}${suffix}.review.json`;
}
