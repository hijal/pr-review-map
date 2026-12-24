import { ANALYZER_PROMPT } from './analyzer.ts';
import { RISK_GUIDE } from './risk-guide.ts';

export { GROUP_TASK, OVERVIEW_TASK } from './tasks.ts';

// Raise this with every change to a prompt, so that old and new reviews can be told apart
export const PROMPT_VERSION = '1';

const LANGUAGE_NAMES: Record<string, string> = { en: 'English', bn: 'Bangla (বাংলা)' };

export function getInstructions(language: string, ownerGuidance: string) {
	const values: Record<string, string> = {
		language: LANGUAGE_NAMES[language],
		risk_guide: RISK_GUIDE,
		review_md_from_base_branch: ownerGuidance
	};
	return ANALYZER_PROMPT.replace(/\{(\w+)\}/g, (_, name: string) => values[name]);
}
