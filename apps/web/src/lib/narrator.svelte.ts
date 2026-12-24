const WORDS_PER_MINUTE = 150;
const MIN_STEP_MS = 3000;

export class Narrator {
	#voices = $state<SpeechSynthesisVoice[]>([]);
	#voiceFailed = $state(false);
	#cancelCurrent = () => {};
	#language: string;

	// Online voices would send the review's text to another company
	readonly voice = $derived(
		this.#voiceFailed
			? undefined
			: this.#voices.find(
					(voice) => voice.localService && baseLanguage(voice.lang) === baseLanguage(this.#language)
				)
	);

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
			this.#wait(text, rate, onend);
		}
	}

	stop() {
		this.#cancelCurrent();
		this.#cancelCurrent = () => {};
	}

	#speak(text: string, voice: SpeechSynthesisVoice, rate: number, onend: () => void) {
		const utterance = new SpeechSynthesisUtterance(text);
		utterance.voice = voice;
		utterance.lang = voice.lang;
		utterance.rate = rate;
		utterance.onend = onend;
		utterance.onerror = () => {
			this.#voiceFailed = true;
			this.#wait(text, rate, onend);
		};
		this.#cancelCurrent = () => {
			utterance.onend = null;
			utterance.onerror = null;
			speechSynthesis.cancel();
		};
		speechSynthesis.speak(utterance);
	}

	#wait(text: string, rate: number, onend: () => void) {
		const words = text.split(/\s+/).length;
		const duration = Math.max(MIN_STEP_MS, (words / WORDS_PER_MINUTE) * 60_000) / rate;
		const timer = setTimeout(onend, duration);
		this.#cancelCurrent = () => clearTimeout(timer);
	}
}

function baseLanguage(tag: string) {
	return tag.toLowerCase().split(/[-_]/)[0];
}
