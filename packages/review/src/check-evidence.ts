import { escapeTags } from './pr-content.ts';

const LINE_MARK = /^[+\- ]?\s*\d*\|\s?/;

// Returns the line in the head commit, null when only removed lines match, or undefined when the quote is wrong
export function locateEvidence(
	{ evidence, line }: { evidence: string; line: number | null },
	{ headText, baseText }: { headText: string; baseText: string }
): number | null | undefined {
	const quoted = evidence.split('\n').map(normalize).filter(Boolean);
	// A lone bracket is in nearly every file, so it proves nothing
	if (!quoted.some((part) => /[\p{L}\p{N}]/u.test(part))) {
		return undefined;
	}
	const head = headText.split('\n').map(normalize);
	const base = baseText.split('\n').map(normalize);
	const all = [...head, ...base];
	if (!quoted.every((part) => all.some((source) => source.includes(part)))) {
		return undefined;
	}

	const matches = head.flatMap((source, index) => (source.includes(quoted[0]) ? [index + 1] : []));
	if (matches.length === 0) {
		return null;
	}
	const claimed = line ?? 0;
	if (matches.some((start) => claimed >= start && claimed < start + quoted.length)) {
		return claimed;
	}
	return matches.reduce((best, match) =>
		Math.abs(match - claimed) < Math.abs(best - claimed) ? match : best
	);
}

function normalize(line: string) {
	return escapeTags(line).replace(LINE_MARK, '').replace(/\s+/g, ' ').trim();
}
