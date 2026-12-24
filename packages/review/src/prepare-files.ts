import type { ChangedFile, CollectedChange } from '@pr-review-map/collect';

const MAX_FILE_CHARS = 60_000;
const MAX_GROUP_CHARS = 100_000;
const MAX_GROUP_FILES = 30;

export type UnreadReason =
	'binary' | 'secret' | 'submodule' | 'too-large' | 'missing' | 'cut' | 'hidden';

export type PreparedFile = {
	file: ChangedFile;
	// Empty when nothing of the file can be shown
	text: string;
	unread?: UnreadReason;
};

export async function prepareFiles({ files, readChange }: CollectedChange) {
	const added = new Set(files.filter((file) => file.status === 'added').map((file) => file.path));
	const prepared: PreparedFile[] = [];
	const copies: ChangedFile[] = [];
	for (const file of files) {
		if (file.identicalTo !== undefined && added.has(file.path) && added.has(file.identicalTo)) {
			copies.push(file);
		} else {
			prepared.push(await prepareFile(file, readChange));
		}
	}
	return { prepared, copies };
}

async function prepareFile(
	file: ChangedFile,
	readChange: CollectedChange['readChange']
): Promise<PreparedFile> {
	if (file.binary) {
		return { file, text: '', unread: 'binary' };
	}
	const content = await readChange(file);
	if (!('text' in content)) {
		return { file, text: '', unread: content.kind };
	}
	if (content.text.length > MAX_FILE_CHARS) {
		return { file, text: cutText(content.text, MAX_FILE_CHARS), unread: 'cut' };
	}
	return { file, text: content.text, ...(content.hasHiddenKey && { unread: 'hidden' }) };
}

export function cutText(text: string, maxChars: number) {
	const end = text.lastIndexOf('\n', maxChars);
	return text.slice(0, end === -1 ? maxChars : end);
}

// Files in one folder usually belong together, and a test sits next to its source
export function groupFiles(prepared: PreparedFile[]) {
	const readable = prepared
		.filter(({ unread }) => unread === undefined || unread === 'cut' || unread === 'hidden')
		.toSorted((a, b) => (a.file.path < b.file.path ? -1 : 1));
	const groups: PreparedFile[][] = [];
	let size = 0;
	for (const item of readable) {
		const group = groups.at(-1);
		if (group && group.length < MAX_GROUP_FILES && size + item.text.length <= MAX_GROUP_CHARS) {
			group.push(item);
			size += item.text.length;
		} else {
			groups.push([item]);
			size = item.text.length;
		}
	}
	return groups;
}
