import { Dexie, type EntityTable } from 'dexie';
import { localDate, newSrs, review, type Rating, type SrsState } from './srs.ts';
import { isNew } from './quiz-engine.ts';
import type { Progress } from './progress.ts';
import notes from './data/seed-a1-grammar.json';
import seed from './data/seed-a1-vocab.json';

export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'] as const;
export type Level = (typeof LEVELS)[number];
export const ARTICLES = ['der', 'die', 'das'] as const;
export type Article = (typeof ARTICLES)[number] | '';

export interface WordInput {
	/** noun without article, or verb infinitive */
	word: string;
	article: Article;
	plural: string;
	meaning: string;
	exampleDe: string;
	exampleVi: string;
	level: Level;
	category: string;
}

export interface Vocab extends WordInput, SrsState {
	id: number;
}

export interface Drill {
	prompt: string;
	options: string[];
	answer: string;
	explanation: string;
}

export interface Grammar {
	id: number;
	slug: string;
	title: string;
	level: Level;
	summary: string;
	/** Markdown */
	content: string;
	examples: { de: string; vi: string; note: string }[];
	drills: Drill[];
	completed: 0 | 1;
}

export interface ReviewLog {
	id: number;
	date: string;
	reviewedCount: number;
	/** seed of that day's random deck */
	dailySeed?: string;
}

export interface UserData {
	vocab: Vocab[];
	/** slugs of completed grammar topics */
	completed: string[];
	logs: Omit<ReviewLog, 'id'>[];
	/** mistakes, speaking schedule and scores; absent in older backups */
	progress?: Progress;
}

// A new database name: the first release used different primary keys, which Dexie cannot alter.
export const db = new Dexie('werkbuch2') as Dexie & {
	vocab: EntityTable<Vocab, 'id'>;
	grammar: EntityTable<Grammar, 'id'>;
	logs: EntityTable<ReviewLog, 'id'>;
	meta: EntityTable<{ key: string; value?: unknown }, 'key'>;
};

db.version(1).stores({
	vocab: '++id, word, article, level, category, nextReview',
	grammar: '++id, &slug, level, completed',
	logs: '++id, &date',
	meta: 'key'
});

/** Row shapes of the first release (database `werkbuch`, backup version 1). */
export interface LegacyData {
	vocab: {
		id: number;
		de: string;
		vi: string;
		genus: Exclude<Article, ''> | null;
		level: Level;
		plural: string;
		exampleDe: string;
		exampleVi: string;
		ease: number;
		interval: number;
		reps: number;
		due: number;
	}[];
	grammar: { id: string }[];
	logs: { at: number }[];
}

export function fromLegacy(old: LegacyData): UserData {
	const days = new Map<string, number>();
	for (const { at } of old.logs) days.set(localDate(at), (days.get(localDate(at)) ?? 0) + 1);
	return {
		vocab: old.vocab.map((v) => ({
			id: v.id,
			word: v.de,
			article: v.genus ?? '',
			plural: v.plural,
			meaning: v.vi,
			exampleDe: v.exampleDe,
			exampleVi: v.exampleVi,
			level: v.level,
			category: '',
			easeFactor: v.ease,
			interval: Math.round(v.interval),
			repetition: v.reps,
			nextReview: localDate(v.due)
		})),
		completed: old.grammar.map((g) => g.id),
		logs: [...days].map(([date, reviewedCount]) => ({ date, reviewedCount }))
	};
}

/** Copies first-release data over once. The old database is left untouched. */
export async function migrateLegacy(): Promise<void> {
	if ((await db.meta.get('migrated')) || !(await Dexie.exists('werkbuch'))) return;
	const old = new Dexie('werkbuch');
	await old.open();
	const data = fromLegacy({
		vocab: await old.table('vocab').toArray(),
		grammar: await old.table('grammar').toArray(),
		logs: await old.table('logs').toArray()
	});
	old.close();
	await db.transaction('rw', db.vocab, db.grammar, db.logs, db.meta, async () => {
		if (await db.meta.get('migrated')) return;
		await replaceAll(data);
		await db.meta.add({ key: 'migrated' });
	});
}

/** Topic names used before the eight-module notes. */
const OLD_SLUGS: Record<string, string> = {
	alphabet: 'alphabet-umlaut',
	genus: 'genus-nomen',
	trennbar: 'trennbare-verben',
	kasus: 'kasus-nom-akk',
	satzbau: 'satzbau-fragen'
};

/** Replaces words, review log and grammar ticks in one transaction. */
export function replaceAll(data: UserData): Promise<void> {
	return db.transaction('rw', db.vocab, db.grammar, db.logs, db.meta, async () => {
		if (data.progress) await db.meta.put({ key: 'progress', value: data.progress });
		await db.vocab.clear();
		await db.logs.clear();
		await db.vocab.bulkAdd(data.vocab);
		await db.logs.bulkAdd(data.logs as ReviewLog[]);
		const done = new Set(data.completed.map((slug) => OLD_SLUGS[slug] ?? slug));
		await db.grammar.toCollection().modify((g) => {
			g.completed = done.has(g.slug) ? 1 : 0;
		});
	});
}

/** Refreshes the built-in notes, keeping each topic's completed flag. */
export function syncGrammar(): Promise<void> {
	return db.transaction('rw', db.grammar, async () => {
		const old = await db.grammar.toArray();
		const done = new Set(old.filter((g) => g.completed).map((g) => OLD_SLUGS[g.slug] ?? g.slug));
		await db.grammar.clear();
		await db.grammar.bulkAdd(
			notes.map((n) => ({ ...n, level: n.level as Level, completed: done.has(n.slug) ? 1 : 0 }) as Grammar)
		);
	});
}

const seedRows = () => (seed as WordInput[]).map((w) => ({ ...w, ...newSrs() }) as Vocab);
const wordKey = (w: WordInput) => `${w.article} ${w.word}`.toLowerCase();

/**
 * Seeds an empty notebook. A notebook from before the large word list gets the missing
 * words once; its own words keep their schedule and only gain a missing category.
 */
export function seedContent(): Promise<void> {
	// check and insert share one transaction, so two tabs cannot seed twice
	return db.transaction('rw', db.vocab, db.meta, async () => {
		const have = await db.vocab.toArray();
		if (have.length && (await db.meta.get('words-140'))) return;
		const rows = seedRows();
		const categories = new Map(rows.map((w) => [wordKey(w), w.category]));
		const known = new Set(have.map(wordKey));
		for (const w of have) {
			const category = categories.get(wordKey(w));
			if (!w.category && category) await db.vocab.update(w.id, { category });
		}
		await db.vocab.bulkAdd(rows.filter((w) => !known.has(wordKey(w))));
		await db.meta.put({ key: 'words-140' });
	});
}

export async function initDb(): Promise<void> {
	await syncGrammar(); // first, so migrated ticks have rows to land on
	await migrateLegacy();
	await seedContent();
}

export const addWord = (word: WordInput) => db.vocab.add({ ...word, ...newSrs() } as Vocab);

/** Adds words that are not in the notebook yet; returns how many were new. */
export function addWords(words: WordInput[]): Promise<number> {
	return db.transaction('rw', db.vocab, async () => {
		const have = new Set((await db.vocab.toArray()).map(wordKey));
		let added = 0;
		for (const w of words) {
			if (have.has(wordKey(w))) continue;
			have.add(wordKey(w));
			await addWord(w);
			added++;
		}
		return added;
	});
}

/** Re-reads the card inside the transaction so an edit made elsewhere is not overwritten. */
export function rateCard(id: number, rating: Rating): Promise<Vocab | undefined> {
	return db.transaction('rw', db.vocab, db.logs, async () => {
		const card = await db.vocab.get(id);
		if (!card) return undefined;
		const date = localDate();
		// a right answer on a card that is not due yet (extra drill) must not push it further out
		const early = !isNew(card) && card.nextReview > date && rating !== 'again';
		const next = early ? card : { ...card, ...review(card, rating) };
		await db.vocab.put(next);
		const log = await db.logs.get({ date });
		if (log) await db.logs.update(log.id, { reviewedCount: log.reviewedCount + 1 });
		else await db.logs.add({ date, reviewedCount: 1, dailySeed: date } as ReviewLog);
		return next;
	});
}
