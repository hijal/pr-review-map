import { expect, it, vi } from 'vitest';
import { createMeter } from './meter.ts';

const after = (ms: number) => new Date(Date.now() + ms);

it('waits for a short limit instead of stopping', async () => {
	const reserve = vi.fn<() => Date | undefined>().mockReturnValueOnce(after(20));
	await createMeter(reserve, () => undefined).beforeRequest();
	expect(reserve).toHaveBeenCalledTimes(2);
});

it('stops at a long limit', async () => {
	const retryAt = after(60 * 60_000);
	const meter = createMeter(
		() => retryAt,
		() => undefined
	);
	await expect(meter.beforeRequest()).rejects.toMatchObject({ problem: 'limit-reached', retryAt });
});
