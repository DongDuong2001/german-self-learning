interface Alt {
	transcript: string;
}
interface Rec {
	lang: string;
	maxAlternatives: number;
	onresult: ((e: { results: ArrayLike<ArrayLike<Alt>> }) => void) | null;
	onerror: ((e: { error: string }) => void) | null;
	onend: (() => void) | null;
	start(): void;
	stop(): void;
	abort(): void;
}
type Ctor = new () => Rec;

const ctor = (): Ctor | undefined => {
	const w = (typeof window === 'undefined' ? {} : window) as { SpeechRecognition?: Ctor; webkitSpeechRecognition?: Ctor };
	return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

/** Chrome, Edge and Safari have it; Firefox does not. */
export const canListen = () => !!ctor();

let current: Rec | undefined;
export const stopListening = () => current?.stop();

/**
 * Listens once in German and resolves with the browser's alternative transcripts, best first.
 * Rejects with Error(code): "not-allowed" (microphone blocked), "network", "unsupported"...
 */
export function listen(): Promise<string[]> {
	const R = ctor();
	if (!R) return Promise.reject(new Error('unsupported'));
	return new Promise((resolve, reject) => {
		const rec = new R();
		rec.lang = 'de-DE';
		rec.maxAlternatives = 3;
		let heard: string[] = [];
		rec.onresult = (e) => {
			heard = Array.from(e.results[0] ?? [], (a) => a.transcript);
		};
		// "no-speech" is not a failure: the caller just gets an empty list
		rec.onerror = (e) => (e.error === 'no-speech' || e.error === 'aborted' ? undefined : reject(new Error(e.error)));
		rec.onend = () => {
			if (current === rec) current = undefined;
			resolve(heard);
		};
		current = rec;
		rec.start();
	});
}

export interface Result {
	/** the target's words as written, each marked heard or not */
	words: { text: string; ok: boolean }[];
	score: number;
	pass: boolean;
}

const NUM = Object.fromEntries(
	['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn', 'zwanzig'].map((w, i) => [String(i), w])
);
/** Case, punctuation and ß/ss do not count; umlauts do. Digits become words because recognisers write "8" for "acht". */
const norm = (token: string) => {
	const t = token.toLowerCase().replace(/ß/g, 'ss').replace(/[^\p{L}\p{N}]/gu, '');
	return NUM[t] ?? t;
};

/** Longest common word sequence between what the phrase says and what was heard. */
export function compare(target: string, heard: string, passMark = 0.8): Result {
	const shown = target.split(/\s+/).filter(Boolean);
	const a = shown.map(norm);
	const b = heard.split(/\s+/).map(norm).filter(Boolean);
	const L = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
	for (let i = 0; i < a.length; i++)
		for (let j = 0; j < b.length; j++) L[i + 1]![j + 1] = a[i] === b[j] ? L[i]![j]! + 1 : Math.max(L[i]![j + 1]!, L[i + 1]![j]!);
	const ok = new Array<boolean>(a.length).fill(false);
	for (let i = a.length, j = b.length; i > 0 && j > 0; ) {
		if (a[i - 1] === b[j - 1]) {
			ok[i - 1] = true;
			i--;
			j--;
		} else if (L[i - 1]![j]! >= L[i]![j - 1]!) i--;
		else j--;
	}
	const score = a.length ? L[a.length]![b.length]! / a.length : 0;
	return { words: shown.map((text, i) => ({ text, ok: ok[i]! })), score, pass: score >= passMark };
}
