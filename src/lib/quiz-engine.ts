import type { Vocab } from './db.ts';
import { localDate } from './srs.ts';

export type Exercise =
	| { mode: 'classic' }
	| { mode: 'genus' }
	| { mode: 'audio-mcq'; options: string[] }
	| { mode: 'scramble'; tokens: string[]; answer: string }
	| { mode: 'cloze'; before: string; after: string; answer: string; options: string[] };

export type Mode = Exercise['mode'];
type Rng = () => number;

export const MODE_TITLE: Record<Mode, string> = {
	classic: 'Flashcard',
	genus: 'Der, die or das?',
	'audio-mcq': 'Listen and choose',
	scramble: 'Build the sentence',
	cloze: 'Fill the gap'
};

export const GOALS = [10, 20, 30] as const;

/** The same seed always gives the same sequence, so a refresh does not reshuffle the day. */
export function seededRng(seed: string): Rng {
	let a = 2166136261;
	for (const c of seed) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
	return () => {
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

export function shuffle<T>(list: T[], rng: Rng = Math.random): T[] {
	const out = [...list];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(rng() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

/** Never reviewed. A failed card also has repetition 0, but its ease has dropped. */
export const isNew = (c: Vocab) => c.repetition === 0 && c.interval === 0 && c.easeFactor === 2.5;

/** Every due review, then today's share of unseen words up to the daily goal. */
export function dailyQueue(
	vocab: Vocab[],
	{ today = localDate(), goal = 20, reviewed = 0 } = {}
): Vocab[] {
	const due = vocab
		.filter((c) => !isNew(c) && c.nextReview <= today)
		.sort((a, b) => a.nextReview.localeCompare(b.nextReview) || a.easeFactor - b.easeFactor);
	const rank = new Map(vocab.map((c) => [c.id, seededRng(`${today}:${c.id}`)()]));
	const fresh = vocab
		.filter((c) => isNew(c) && c.nextReview <= today)
		.sort((a, b) => rank.get(a.id)! - rank.get(b.id)!)
		.slice(0, Math.max(0, goal - reviewed - due.length));
	return [...due, ...fresh];
}

/** A random batch on demand: unseen words first, topped up with known ones. */
export function extraRound(vocab: Vocab[], size: number, rng: Rng = Math.random): Vocab[] {
	const unseen = shuffle(vocab.filter(isNew), rng);
	const known = shuffle(vocab.filter((c) => !isNew(c)), rng);
	return shuffle([...unseen, ...known].slice(0, size), rng);
}

/** Words of a sentence without punctuation, so the last token does not give itself away. */
export const tokenize = (sentence: string) =>
	sentence
		.split(/\s+/)
		.map((t) => t.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''))
		.filter(Boolean);

function blank(sentence: string, word: string) {
	const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
	const match = new RegExp(`(?<!\\p{L})${escaped}(?!\\p{L})`, 'iu').exec(sentence);
	if (!match) return null;
	return {
		before: sentence.slice(0, match.index),
		after: sentence.slice(match.index + match[0].length),
		answer: match[0]
	};
}

/** Typed answers ignore case and may spell umlauts out (ae, oe, ue, ss). */
export function sameText(input: string, answer: string): boolean {
	const norm = (s: string) =>
		s.trim().toLocaleLowerCase('de').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
	return norm(input) === norm(answer);
}

function others(card: Vocab, pool: Vocab[], key: 'word' | 'meaning', rng: Rng): string[] {
	// same kind of word and category first, so the wrong choices are plausible
	const score = (w: Vocab) => Number(!w.article === !card.article) * 2 + Number(w.category === card.category);
	const ranked = shuffle(pool, rng).sort((a, b) => score(b) - score(a));
	return [...new Set(ranked.map((w) => w[key]).filter((v) => v !== card[key]))].slice(0, 3);
}

export function buildExercise(
	card: Vocab,
	pool: Vocab[],
	{ canSpeak = true, rng = Math.random as Rng, history = [] as Mode[] } = {}
): Exercise {
	// a third identical mode in a row is not allowed
	const [a, b] = history.slice(-2);
	const capped = history.length >= 2 && a === b ? b : null;
	// new words are learned on the flashcard unless that would break the cap
	if (card.repetition === 0 && capped !== 'classic') return { mode: 'classic' };

	const choices: Exercise[] = [{ mode: 'classic' }];
	if (card.article) choices.push({ mode: 'genus' });

	const meanings = others(card, pool, 'meaning', rng);
	if (canSpeak && meanings.length === 3)
		choices.push({ mode: 'audio-mcq', options: shuffle([card.meaning, ...meanings], rng) });

	// a word not yet learned only gets recognition exercises
	if (card.repetition > 0) {
		const words = tokenize(card.exampleDe);
		if (words.length >= 3 && words.length <= 10) {
			const answer = words.join(' ');
			let tokens = shuffle(words, rng);
			if (tokens.join(' ') === answer) tokens = [...tokens.slice(1), tokens[0]];
			choices.push({ mode: 'scramble', tokens, answer });
		}
		const gap = blank(card.exampleDe, card.word);
		if (gap) {
			const options = shuffle([gap.answer, ...others(card, pool, 'word', rng)], rng);
			choices.push({ mode: 'cloze', ...gap, options });
		}
	}

	const allowed = choices.filter((c) => c.mode !== capped);
	return allowed[Math.floor(rng() * allowed.length)] ?? { mode: 'classic' };
}

/** The exercise a card gets in today's session, so the desk preview and the arena agree. */
export const dailyExercise = (
	card: Vocab,
	pool: Vocab[],
	history: Mode[],
	{ today = localDate(), canSpeak = true } = {}
) => buildExercise(card, pool, { canSpeak, history, rng: seededRng(`${today}#${card.id}`) });

export function planModes(queue: Vocab[], pool: Vocab[], options: { today?: string; canSpeak?: boolean } = {}): Mode[] {
	const history: Mode[] = [];
	for (const card of queue) history.push(dailyExercise(card, pool, history, options).mode);
	return history;
}
