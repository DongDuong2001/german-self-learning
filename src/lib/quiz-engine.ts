import type { Vocab } from './db.ts';

export type Exercise =
	| { mode: 'classic' }
	| { mode: 'genus' }
	| { mode: 'audio-mcq'; options: string[] }
	| { mode: 'scramble'; tokens: string[]; answer: string }
	| { mode: 'cloze'; before: string; after: string; answer: string; options: string[] };

export type Mode = Exercise['mode'];
type Rng = () => number;

export function shuffle<T>(list: T[], rng: Rng = Math.random): T[] {
	const out = [...list];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(rng() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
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
	// same kind of word first, so the article does not rule choices out
	const ranked = shuffle(pool, rng).sort(
		(a, b) => Number(!a.article !== !card.article) - Number(!b.article !== !card.article)
	);
	return [...new Set(ranked.map((w) => w[key]).filter((v) => v !== card[key]))].slice(0, 3);
}

export function buildExercise(
	card: Vocab,
	pool: Vocab[],
	{ canSpeak = true, rng = Math.random as Rng } = {}
): Exercise {
	// new words are always learned first
	if (card.repetition === 0) return { mode: 'classic' };

	const choices: Exercise[] = [{ mode: 'classic' }];
	if (card.article) choices.push({ mode: 'genus' });

	const meanings = others(card, pool, 'meaning', rng);
	if (canSpeak && meanings.length === 3)
		choices.push({ mode: 'audio-mcq', options: shuffle([card.meaning, ...meanings], rng) });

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

	return choices[Math.floor(rng() * choices.length)];
}
