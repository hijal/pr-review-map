const MIN_MS = 600;
const MAX_MS = 1300;
const PX_PER_MS = 2;
const STOP_EVENTS = ['wheel', 'touchstart', 'keydown'] as const;

let cancelScroll: (() => void) | undefined;

export function scrollToElement(target: HTMLElement) {
	cancelScroll?.();
	if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
		target.scrollIntoView({ block: 'center' });
		return;
	}

	const startY = window.scrollY;
	const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
	const desiredY = startY + target.getBoundingClientRect().top - window.innerHeight / 3;
	const targetY = Math.min(maxScroll, Math.max(0, desiredY));
	const distance = targetY - startY;
	if (Math.abs(distance) < 4) {
		return;
	}

	const duration = Math.min(MAX_MS, Math.max(MIN_MS, Math.abs(distance) / PX_PER_MS));
	const startTime = performance.now();
	let frame = 0;

	const stop = () => {
		cancelAnimationFrame(frame);
		for (const event of STOP_EVENTS) {
			window.removeEventListener(event, stop);
		}
		cancelScroll = undefined;
	};
	cancelScroll = stop;
	for (const event of STOP_EVENTS) {
		window.addEventListener(event, stop, { passive: true });
	}

	const step = (now: number) => {
		const progress = Math.min(1, (now - startTime) / duration);
		const eased = 0.5 * (1 - Math.cos(Math.PI * progress));
		window.scrollTo({ top: startY + distance * eased, behavior: 'instant' });
		if (progress < 1) {
			frame = requestAnimationFrame(step);
		} else {
			stop();
		}
	};
	frame = requestAnimationFrame(step);
}
