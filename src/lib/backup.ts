import {
	ARTICLES,
	db,
	fromLegacy,
	LEVELS,
	type LegacyData,
	type UserData,
	type WordInput
} from './db.ts';
import { cleanProgress } from './progress.ts';

export interface Backup extends UserData {
	app: 'werkbuch';
	version: 2;
}

export type Imported = { kind: 'backup'; data: UserData } | { kind: 'words'; words: WordInput[] };

type Check = (v: unknown) => boolean;
const str: Check = (v) => typeof v === 'string';
const text: Check = (v) => typeof v === 'string' && v.trim() !== '';
const num: Check = (v) => typeof v === 'number' && Number.isFinite(v);
const id: Check = (v) => Number.isInteger(v) && (v as number) > 0;
const date: Check = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const oneOf =
	(list: readonly unknown[]): Check =>
	(v) =>
		list.includes(v);

const WORD = {
	word: text,
	article: oneOf([...ARTICLES, '']),
	plural: str,
	meaning: text,
	exampleDe: str,
	exampleVi: str,
	level: oneOf(LEVELS),
	category: str
};
const VOCAB = { id, ...WORD, easeFactor: num, interval: num, repetition: num, nextReview: date };
const LOG = { date, reviewedCount: num };
const OLD_VOCAB = {
	id,
	de: text,
	vi: text,
	level: oneOf(LEVELS),
	genus: oneOf([...ARTICLES, null]),
	plural: str,
	exampleDe: str,
	exampleVi: str,
	ease: num,
	interval: num,
	reps: num,
	due: num
};

/** Keeps only the known keys of every row and throws on the first bad value. */
function rows<T>(value: unknown, shape: Record<string, Check>, name: string, unique?: string): T[] {
	if (!Array.isArray(value)) throw new Error(`No "${name}" list found.`);
	const seen = new Set<unknown>();
	return value.map((row, i) => {
		const clean: Record<string, unknown> = {};
		for (const [key, ok] of Object.entries(shape)) {
			const v = (row as Record<string, unknown> | null)?.[key];
			if (!ok(v)) throw new Error(`Invalid "${key}" in ${name} #${i + 1}.`);
			clean[key] = v;
		}
		if (unique) {
			if (seen.has(clean[unique])) throw new Error(`Duplicate ${unique} in ${name} #${i + 1}.`);
			seen.add(clean[unique]);
		}
		return clean as T;
	});
}

/** Accepts a backup file (either release) or a plain array of words. */
export function parseImport(input: string): Imported {
	// pasted generator output often keeps its ```json fence
	const json = input.trim().replace(/^```(?:json)?\s*|\s*```$/g, '');
	let data: any;
	try {
		data = JSON.parse(json);
	} catch {
		throw new Error('That is not valid JSON.');
	}
	if (Array.isArray(data)) {
		const defaults = { article: '', plural: '', exampleDe: '', exampleVi: '', level: 'A1', category: '' };
		const filled = data.map((w) => ({ ...defaults, ...w }));
		return { kind: 'words', words: rows<WordInput>(filled, WORD, 'words') };
	}
	if (data?.app === 'werkbuch' && data.version === 1) {
		const old: LegacyData = {
			vocab: rows(data.vocab, OLD_VOCAB, 'vocab', 'id'),
			grammar: rows(data.grammar, { id: text }, 'grammar'),
			logs: rows(data.logs, { at: num }, 'logs')
		};
		return { kind: 'backup', data: fromLegacy(old) };
	}
	if (data?.app === 'werkbuch' && data.version === 2) {
		if (!Array.isArray(data.completed) || !data.completed.every(str))
			throw new Error('No "completed" list found.');
		return {
			kind: 'backup',
			data: {
				vocab: rows(data.vocab, VOCAB, 'vocab', 'id'),
				completed: data.completed,
				logs: rows(data.logs, LOG, 'logs', 'date'),
				progress: data.progress === undefined ? undefined : cleanProgress(data.progress)
			}
		};
	}
	throw new Error('Not a Werkbuch backup or word list.');
}

export function exportBackup(): Promise<Backup> {
	return db.transaction('r', db.vocab, db.grammar, db.logs, db.meta, async () => ({
		app: 'werkbuch' as const,
		version: 2 as const,
		vocab: await db.vocab.toArray(),
		completed: (await db.grammar.where('completed').equals(1).toArray()).map((g) => g.slug),
		logs: (await db.logs.toArray()).map(({ date, reviewedCount }) => ({ date, reviewedCount })),
		progress: cleanProgress((await db.meta.get('progress'))?.value)
	}));
}
