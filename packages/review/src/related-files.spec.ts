import { expect, it } from 'vitest';
import { listChangedNames } from './related-files.ts';

function namesIn(text: string, headText = '') {
	const file = {
		path: 'src/a.ts',
		status: 'modified',
		binary: false,
		added: 1,
		deleted: 0
	} as const;
	return listChangedNames({ file, text: `@@\n${text}` }, headText);
}

it('finds the function and class around a changed line, also when the diff does not show them', () => {
	const head = [
		'class Notes {',
		'	other() {',
		'	}',
		'	saveNote(name) {',
		'		if (name) {',
		'			const path = clean(name);'
	].join('\n');
	expect(namesIn('+    6| \t\t\tconst path = clean(name);', head)).toEqual(['saveNote', 'Notes']);
	expect(namesIn('     5| \t\tif (name) {\n-     | \t\t\tcheck(name);', head)).toEqual([
		'saveNote',
		'Notes'
	]);
});

it.each([
	['	async readAll(path: string) {', 'readAll'],
	['func (s *Store) Save(name string) error {', 'Save'],
	['    def load_user(self, id):', 'load_user'],
	['public static String formatName(String name) {', 'formatName'],
	['export const limits = {', 'limits']
])('reads the name in %s', (line, name) => {
	expect(namesIn(`+    1| ${line}`)).toEqual([name]);
});

it('ignores control flow and local variables', () => {
	expect(namesIn('+    1| 	if (ready(x)) {\n+    2| 	const local = 1;')).toEqual([]);
});

it('looks for the old name of a file that is gone', () => {
	const file = { status: 'deleted', binary: false, added: 0, deleted: 1 } as const;
	expect(listChangedNames({ file: { ...file, path: 'src/save-note.ts' }, text: '' }, '')).toEqual([
		'save-note'
	]);
});

it('stays fast on a file made to slow it down', () => {
	const changes = Array.from({ length: 5000 }, (_, index) => `+${200_002 + index}|  x`).join('\n');
	const head = `a(${'){'.repeat(100_000)}x${'\n'.repeat(200_001)}${' x\n'.repeat(5000)}`;
	expect(namesIn(changes, head)).toEqual([]);
});
