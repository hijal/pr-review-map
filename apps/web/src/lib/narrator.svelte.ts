import { baseStepDurationMs, remainingDurationMs } from '#lib/tour-timing.ts';

type ActiveTimer = {
	kind: 'timer';
	baseMs: number;
	onend: () => void;
};

type ActiveSpeech = {
	kind: 'speech';
	text: string;
	voice: SpeechSynthesisVoice;
	onend: () => void;
};

export class Narrator {
	#voices = $state<SpeechSynthesisVoice[]>([]);
	#voiceFailed = $state(false);
	#progress = $state(0);
	#cancelCurrent = () => {};
	#active: ActiveTimer | ActiveSpeech | undefined;
	#language: string;

	// Online voices would send the review's text to another company
	readonly voice = $derived(
		this.#voiceFailed
			? undefined
			: this.#voices.find(
					(voice) => voice.localService && baseLanguage(voice.lang) === baseLanguage(this.#language)
				)
	);

	readonly progress = $derived(this.#progress);

	constructor(language: string) {
		this.#language = language;
	}

	watchVoices() {
		const update = () => {
			this.#voices = speechSynthesis.getVoices();
		};
		update();
		speechSynthesis.addEventListener('voiceschanged', update);
		return () => {
			speechSynthesis.removeEventListener('voiceschanged', update);
			this.stop();
		};
	}

	narrate(text: string, rate: number, onend: () => void) {
		this.stop();
		if (this.voice) {
			this.#speak(text, this.voice, rate, onend);
		} else {
			this.#wait(baseStepDurationMs(text), rate, 0, onend);
		}
	}

	setRate(rate: number) {
		const current = this.#active;
		if (!current) {
			return;
		}
		if (current.kind === 'timer') {
			const progress = this.#progress;
			this.#cancelCurrent();
			this.#wait(current.baseMs, rate, progress, current.onend);
		} else {
			this.#cancelCurrent();
			this.#speak(current.text, current.voice, rate, current.onend);
		}
	}

	stop() {
		this.#cancelCurrent();
		this.#cancelCurrent = () => {};
		this.#active = undefined;
		this.#progress = 0;
	}

	#speak(text: string, voice: SpeechSynthesisVoice, rate: number, onend: () => void) {
		this.#active = { kind: 'speech', text, voice, onend };
		this.#progress = 0;
		const utterance = new SpeechSynthesisUtterance(text);
		utterance.voice = voice;
		utterance.lang = voice.lang;
		utterance.rate = rate;
		utterance.onend = () => {
			this.#active = undefined;
			onend();
		};
		utterance.onerror = () => {
			this.#voiceFailed = true;
			this.#wait(baseStepDurationMs(text), rate, 0, onend);
		};
		// Defers speak() one tick so Chromium finishes any prior cancel() first
		const startTimer = setTimeout(() => {
			speechSynthesis.speak(utterance);
		}, 0);
		this.#cancelCurrent = () => {
			clearTimeout(startTimer);
			utterance.onend = null;
			utterance.onerror = null;
			speechSynthesis.cancel();
		};
	}

	#wait(baseMs: number, rate: number, startProgress: number, onend: () => void) {
		this.#active = { kind: 'timer', baseMs, onend };
		this.#progress = startProgress;
		const totalAtRate = baseMs / rate;
		const remaining = remainingDurationMs(baseMs, startProgress, rate);
		const startedAt = performance.now();
		let frame = 0;

		const tick = (now: number) => {
			const elapsed = Math.max(0, now - startedAt);
			this.#progress = Math.min(1, startProgress + elapsed / totalAtRate);
			if (this.#progress < 1) {
				frame = requestAnimationFrame(tick);
			}
		};
		frame = requestAnimationFrame(tick);

		const timer = setTimeout(() => {
			cancelAnimationFrame(frame);
			this.#active = undefined;
			this.#progress = 0;
			onend();
		}, remaining);

		this.#cancelCurrent = () => {
			clearTimeout(timer);
			cancelAnimationFrame(frame);
		};
	}
}

function baseLanguage(tag: string) {
	return tag.toLowerCase().split(/[-_]/)[0];
}
