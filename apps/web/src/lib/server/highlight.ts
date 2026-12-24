import type { ReviewResult } from '@pr-review-map/core';
import {
	bundledLanguages,
	codeToTokens,
	type BundledLanguage,
	type GrammarState,
	type ThemeRegistration
} from 'shiki';
import type { CodeColor, CodeToken, FindingCode, ReviewCode } from '#lib/code-tokens.ts';

// Some code is slow to read, also on purpose, and the page waits for it. The rest is shown without colours
const MAX_TOTAL_MS = 2_000;
const MAX_CODE_CHARS = 3_000;
const MAX_LINE_CHARS = 200;

const SCOPES: Record<CodeColor, string[]> = {
	comment: ['comment', 'punctuation.definition.comment'],
	keyword: ['keyword', 'storage', 'entity.name.tag'],
	string: ['string', 'punctuation.definition.string'],
	constant: ['constant', 'support.constant']
};

// The theme only marks the kind of each token. The page's own classes set the colours
const colorsByMark = new Map<string | undefined, CodeColor>();
const theme: ThemeRegistration = { name: 'marks', fg: '#000000', bg: '#ffffff', settings: [] };
for (const color of Object.keys(SCOPES) as CodeColor[]) {
	const mark = `#00000${colorsByMark.size + 1}`;
	colorsByMark.set(mark, color);
	theme.settings?.push({ scope: SCOPES[color], settings: { foreground: mark } });
}

export async function highlightFindings(findings: ReviewResult['findings']): Promise<ReviewCode> {
	const endsAt = Date.now() + MAX_TOTAL_MS;
	const highlight = async (code: string, path: string) => {
		const lang = findLanguage(path);
		if (!lang || code.length > MAX_CODE_CHARS) {
			return undefined;
		}
		return readTokens(code, lang, endsAt);
	};

	const result: ReviewCode = new Map();
	for (const { id, path, evidence, fix } of findings) {
		const code: FindingCode = { evidence: await highlight(evidence, path) };
		if (fix) {
			code.before = await highlight(fix.before, path);
			code.after = await highlight(fix.after, path);
		}
		result.set(id, code);
	}
	return result;
}

async function readTokens(code: string, lang: BundledLanguage, endsAt: number) {
	const result: CodeToken[] = [];
	let grammarState: GrammarState | undefined;
	for (const [index, line] of code.split('\n').entries()) {
		const timeLeft = endsAt - Date.now();
		if (timeLeft <= 0) {
			return undefined;
		}
		const read = await codeToTokens(line, {
			lang,
			theme,
			grammarState,
			tokenizeMaxLineLength: MAX_LINE_CHARS,
			tokenizeTimeLimit: timeLeft
		});
		// Shiki may have stopped inside the line, and then the colours are wrong
		if (Date.now() >= endsAt) {
			return undefined;
		}
		if (index > 0) {
			result.push({ text: '\n' });
		}
		for (const { content, color } of read.tokens.flat()) {
			result.push({ text: content, color: colorsByMark.get(color?.toLowerCase()) });
		}
		grammarState = read.grammarState;
	}
	return result;
}

// Most file endings are also a language name, and so are names like Dockerfile
function findLanguage(path: string) {
	const name = path.slice(path.lastIndexOf('/') + 1).toLowerCase();
	const ending = name.slice(name.lastIndexOf('.') + 1);
	return isLanguage(ending) ? ending : undefined;
}

function isLanguage(name: string): name is BundledLanguage {
	return Object.hasOwn(bundledLanguages, name);
}
