import type { ChangedFile, PrDetails } from '@pr-review-map/collect';
import type { PreparedFile } from './prepare-files.ts';

const MAX_DESCRIPTION = 10_000;
const MAX_COMMITS = 50;
const MAX_COMMIT_MESSAGE = 500;
const MAX_LISTED_FILES = 500;

// Text from the pull request must not be able to close its own block
export function escapeTags(text: string) {
	return text.replace(
		/<(?=\/?(?:pr_content|groups|findings|gaps|review|owner_guidance|risk_guide)\b)/gi,
		'&lt;'
	);
}

export function wrapPrContent(text: string) {
	return `<pr_content>\n${escapeTags(text)}\n</pr_content>`;
}

export type PrText = Pick<
	PrDetails,
	'title' | 'description' | 'baseBranch' | 'headBranch' | 'commitMessages'
>;

export function describePr(details: PrText, files: ChangedFile[]) {
	const commits = details.commitMessages
		.slice(0, MAX_COMMITS)
		.map((message) => `- ${message.slice(0, MAX_COMMIT_MESSAGE)}`);
	const listed = files.slice(0, MAX_LISTED_FILES).map(describeFile);
	return [
		`Title: ${details.title}`,
		`Branches: ${details.headBranch} into ${details.baseBranch}`,
		`Description:\n${details.description.slice(0, MAX_DESCRIPTION)}`,
		`Commits:\n${commits.join('\n')}`,
		`All ${files.length} changed files:\n${listed.join('\n')}`
	].join('\n\n');
}

export function showFiles(group: PreparedFile[]) {
	const shown = group.map(({ file, text, unread }) => {
		const note = unread === 'cut' ? '\n(The rest of this file is not shown)' : '';
		return `=== ${describeFile(file)}\n${text || '(No changed lines)'}${note}`;
	});
	return `Files to review:\n\n${shown.join('\n\n')}`;
}

function describeFile({ path, oldPath, status, added, deleted }: ChangedFile) {
	const renamed = oldPath === undefined ? '' : `, was ${JSON.stringify(oldPath)}`;
	return `${JSON.stringify(path)} (${status}${renamed}, +${added} -${deleted})`;
}
