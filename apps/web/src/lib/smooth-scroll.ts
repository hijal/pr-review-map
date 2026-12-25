const MIN_MS = 650;
const MAX_MS = 1300;
const PX_PER_MS = 2;
const ARRIVE_PROGRESS = 0.85;
const STOP_EVENTS = ['wheel', 'touchstart', 'keydown'] as const;

let cancelScroll: (() => void) | undefined;

export function scrollToElement(target: HTMLElement, onArrive?: () => void) {
	const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
	const desiredY = window.scrollY + target.getBoundingClientRect().top - window.innerHeight / 3;
	const targetY = Math.min(maxScroll, Math.max(0, desiredY));
	scrollToY(targetY, onArrive);
}

export function scrollToY(targetY: number, onArrive?: () => void) {
	cancelScroll?.();
	const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
	const clampedY = Math.min(maxScroll, Math.max(0, targetY));

	if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
		window.scrollTo({ top: clampedY, behavior: 'instant' });
		onArrive?.();
		return;
	}

	const startY = window.scrollY;
	const distance = clampedY - startY;
	if (Math.abs(distance) < 4) {
		onArrive?.();
		return;
	}

	const duration = Math.min(MAX_MS, Math.max(MIN_MS, Math.abs(distance) / PX_PER_MS));
	const startTime = performance.now();
	let frame = 0;
	let arrived = false;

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
		const eased = 1 - (1 - progress) ** 4;
		window.scrollTo({ top: startY + distance * eased, behavior: 'instant' });
		if (!arrived && progress >= ARRIVE_PROGRESS) {
			arrived = true;
			onArrive?.();
		}
		if (progress < 1) {
			frame = requestAnimationFrame(step);
		} else {
			stop();
		}
	};
	frame = requestAnimationFrame(step);
}
