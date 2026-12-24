import { describe, expect, it } from 'vitest';
import { linePath } from './map-lines.ts';

const canvas = { left: 0, right: 600, top: 0, bottom: 200 };
const column = (index: number) => ({
	left: index * 200,
	right: index * 200 + 144,
	top: 0,
	bottom: 100
});

describe('linePath', () => {
	it('curves straight to the next column', () => {
		expect(linePath(column(0), column(1), canvas)).toBe('M 144 65 C 172 65, 172 35, 200 35');
	});

	it('goes under the boxes when it skips a column', () => {
		expect(linePath(column(2), column(0), canvas)).toBe('M 400 65 H 372 V 198 H 172 V 35 H 144');
	});
});
