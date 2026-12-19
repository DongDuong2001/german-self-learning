import { db, GENERA, LEVELS, type GrammarProgress, type ReviewLog, type Vocab } from './db.ts';
import { RATINGS } from './srs.ts';

export interface Backup {
	app: 'werkbuch';
	version: 1;
	vocab: Vocab[];
	grammar: GrammarProgress[];
	logs: ReviewLog[];
}

type Check = (v: unknown) => boolean;
const str: Check = (v) => typeof v === 'string';
const text: Check = (v) => typeof v === 'string' && v.trim() !== '';
const num: Check = (v) => typeof v === 'number' && Number.isFinite(v);
const id: Check = (v) => Number.isInteger(v) && (v as number) > 0;
const oneOf =
	(list: readonly unknown[]): Check =>
	(v) =>
		list.includes(v);

const VOCAB = {
	id,
	de: text,
	vi: text,
	level: oneOf(LEVELS),
	genus: oneOf([...GENERA, null]),
	plural: str,
	exampleDe: str,
	exampleVi: str,
	ease: num,
	interval: num,
	reps: num,
	lapses: num,
	due: num
};
const GRAMMAR = { id: text, completedAt: num };
const LOG = { id, vocabId: id, rating: oneOf(RATINGS), at: num };

function rows(value: unknown, shape: Record<string, Check>, name: string): unknown[] {
	if (!Array.isArray(value)) throw new Error(`Backup has no "${name}" list.`);
	const ids = new Set<unknown>();
	return value.map((row, i) => {
		const clean: Record<string, unknown> = {};
		for (const [key, ok] of Object.entries(shape)) {
			const v = (row as Record<string, unknown> | null)?.[key];
			if (!ok(v)) throw new Error(`Invalid "${key}" in ${name} #${i + 1}.`);
			clean[key] = v;
		}
		if (ids.has(clean.id)) throw new Error(`Duplicate id in ${name} #${i + 1}.`);
		ids.add(clean.id);
		return clean;
	});
}

export function parseBackup(json: string): Backup {
	let data: Partial<Backup> | null;
	try {
		data = JSON.parse(json);
	} catch {
		throw new Error('That file is not valid JSON.');
	}
	if (data?.app !== 'werkbuch' || data.version !== 1) throw new Error('Not a Werkbuch backup file.');
	return {
		app: 'werkbuch',
		version: 1,
		vocab: rows(data.vocab, VOCAB, 'vocab') as Vocab[],
		grammar: rows(data.grammar, GRAMMAR, 'grammar') as GrammarProgress[],
		logs: rows(data.logs, LOG, 'logs') as ReviewLog[]
	};
}

export async function exportBackup(): Promise<Backup> {
	return db.transaction('r', db.vocab, db.grammar, db.logs, async () => ({
		app: 'werkbuch' as const,
		version: 1 as const,
		vocab: await db.vocab.toArray(),
		grammar: await db.grammar.toArray(),
		logs: await db.logs.toArray()
	}));
}

/** Replaces everything. One transaction: a failure leaves the old data in place. */
export function restoreBackup(backup: Backup): Promise<void> {
	return db.transaction('rw', db.vocab, db.grammar, db.logs, async () => {
		await Promise.all([db.vocab.clear(), db.grammar.clear(), db.logs.clear()]);
		await db.vocab.bulkAdd(backup.vocab);
		await db.grammar.bulkAdd(backup.grammar);
		await db.logs.bulkAdd(backup.logs);
	});
}
