import { Dexie, type EntityTable } from 'dexie';
import { newSrs, review, type Rating, type SrsState } from './srs.ts';
import seed from './data/seed-a1.json';

export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'] as const;
export type Level = (typeof LEVELS)[number];
export const GENERA = ['der', 'die', 'das'] as const;
export type Genus = (typeof GENERA)[number];

export interface WordInput {
	/** without the article; the article is `genus` */
	de: string;
	vi: string;
	level: Level;
	genus: Genus | null;
	plural: string;
	exampleDe: string;
	exampleVi: string;
}

export interface Vocab extends WordInput, SrsState {
	id: number;
}

export interface GrammarProgress {
	id: string;
	completedAt: number;
}

export interface ReviewLog {
	id: number;
	vocabId: number;
	rating: Rating;
	at: number;
}

export const db = new Dexie('werkbuch') as Dexie & {
	vocab: EntityTable<Vocab, 'id'>;
	grammar: EntityTable<GrammarProgress, 'id'>;
	logs: EntityTable<ReviewLog, 'id'>;
};

db.version(1).stores({
	vocab: '++id, level, genus, due',
	grammar: 'id',
	logs: '++id, vocabId, at'
});

export function seedIfEmpty(): Promise<void> {
	// count and insert share one transaction, so two tabs cannot seed twice
	return db.transaction('rw', db.vocab, async () => {
		if ((await db.vocab.count()) > 0) return;
		await db.vocab.bulkAdd((seed as WordInput[]).map((w) => ({ ...w, ...newSrs() }) as Vocab));
	});
}

export const dueCards = (now = Date.now()) => db.vocab.where('due').belowOrEqual(now).sortBy('due');

export const addWord = (word: WordInput) => db.vocab.add({ ...word, ...newSrs() } as Vocab);

/** Re-reads the card inside the transaction so an edit made elsewhere is not overwritten. */
export function rateCard(id: number, rating: Rating): Promise<Vocab | undefined> {
	return db.transaction('rw', db.vocab, db.logs, async () => {
		const card = await db.vocab.get(id);
		if (!card) return undefined;
		const now = Date.now();
		const next = { ...card, ...review(card, rating, now) };
		await db.vocab.put(next);
		await db.logs.add({ vocabId: id, rating, at: now } as ReviewLog);
		return next;
	});
}
