const WORDS_PER_MINUTE = 200;
const MIN_STEP_MS = 3_000;

export function baseStepDurationMs(text: string) {
	const words = text.trim() === '' ? 0 : text.trim().split(/\s+/).length;
	return Math.max(MIN_STEP_MS, (words / WORDS_PER_MINUTE) * 60_000);
}

export function remainingDurationMs(baseMs: number, progress: number, rate: number) {
	const clamped = Math.min(1, Math.max(0, progress));
	return Math.max(0, ((1 - clamped) * baseMs) / rate);
}
