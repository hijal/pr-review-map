import { ANALYZER_PROMPT } from './analyzer.ts';
import { RISK_GUIDE } from './risk-guide.ts';
import { MAP_PROMPT } from './map.ts';

export { getMapTask, getVerifyTask, GROUP_TASK, OVERVIEW_TASK } from './tasks.ts';
export { VERIFIER_PROMPT } from './verifier.ts';

// Raise this with every change to a prompt, so that old and new reviews can be told apart
export const PROMPT_VERSION = '3';

export const LANGUAGE_NAMES: Record<string, string> = { en: 'English', bn: 'Bangla (বাংলা)' };

export function getInstructions(language: string, ownerGuidance: string) {
	return fill(ANALYZER_PROMPT, {
		language: LANGUAGE_NAMES[language],
		risk_guide: RISK_GUIDE,
		review_md_from_base_branch: ownerGuidance
	});
}

export function getMapInstructions(language: string) {
	return fill(MAP_PROMPT, { language: LANGUAGE_NAMES[language] });
}

function fill(prompt: string, values: Record<string, string>) {
	return prompt.replace(/\{(\w+)\}/g, (_, name: string) => values[name]);
}
