import { describe, expect, it } from 'vitest';
import { baseStepDurationMs, remainingDurationMs } from './tour-timing.ts';

describe('tour timing', () => {
	it('computes reading duration from word count with a minimum floor', () => {
		expect(baseStepDurationMs('Short step')).toBe(3_000);
		expect(baseStepDurationMs(Array.from({ length: 40 }, () => 'word').join(' '))).toBe(12_000);
	});

	it('scales only the remaining portion when speed changes mid-step', () => {
		expect(remainingDurationMs(12_000, 0, 1)).toBe(12_000);
		expect(remainingDurationMs(12_000, 0, 1.5)).toBe(8_000);
		expect(remainingDurationMs(12_000, 0.5, 1.5)).toBe(4_000);
		expect(remainingDurationMs(12_000, 0.5, 2)).toBe(3_000);
	});
});
