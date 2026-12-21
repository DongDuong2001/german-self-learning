import { db } from './db.ts';
import { addDays, localDate } from './srs.ts';

export type MistakeKind = 'word' | 'phrase' | 'test' | 'verb';

/** Something you got wrong, kept until you know it three times in a row. */
export interface Mistake {
	key: string;
	kind: MistakeKind;
	prompt: string;
	answer: string;
	/** a hint shown with the answer */
	note?: string;
	/** German text to play aloud */
	say?: string;
	date: string;
	wrong: number;
	right: number;
}

/** Speaking practice schedule of one phrase: `n` passes in a row, next due on `due`. */
export interface Spoken {
	n: number;
	due: string;
}

export interface Score {
	id: string;
	date: string;
	score: number;
	total: number;
}

export interface Progress {
	mistakes: Mistake[];
	speak: Record<string, Spoken>;
	/** ids of phrases typed correctly in dictation */
	dictated: string[];
	tests: Score[];
	/** date of the last exported backup */
	lastExport?: string;
}

export const emptyProgress = (): Progress => ({ mistakes: [], speak: {}, dictated: [], tests: [] });

const KEY = 'progress';
export const MISTAKE_CAP = 300;
export const KNOWN_AFTER = 3;
/** days until a phrase comes back after 1, 2, 3... passes in a row */
export const GAPS = [1, 3, 7, 14, 30] as const;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const s = (v: unknown) => (typeof v === 'string' ? v : '');
const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const day = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : localDate());
const KINDS: readonly string[] = ['word', 'phrase', 'test', 'verb'];

/** Rebuilds a Progress from anything (an old row, a hand-edited backup), dropping what does not fit. */
export function cleanProgress(raw: unknown): Progress {
	const p = emptyProgress();
	if (!isObj(raw)) return p;
	if (Array.isArray(raw.mistakes))
		for (const m of raw.mistakes) {
			if (!isObj(m) || !s(m.key) || !s(m.prompt) || !s(m.answer) || !KINDS.includes(s(m.kind))) continue;
			p.mistakes.push({
				key: s(m.key),
				kind: m.kind as MistakeKind,
				prompt: s(m.prompt),
				answer: s(m.answer),
				note: s(m.note) || undefined,
				say: s(m.say) || undefined,
				date: day(m.date),
				wrong: n(m.wrong),
				right: n(m.right)
			});
		}
	if (isObj(raw.speak))
		for (const [id, v] of Object.entries(raw.speak)) if (isObj(v)) p.speak[id] = { n: n(v.n), due: day(v.due) };
	if (Array.isArray(raw.dictated)) p.dictated = raw.dictated.filter((x): x is string => typeof x === 'string');
	if (Array.isArray(raw.tests))
		for (const t of raw.tests)
			if (isObj(t) && s(t.id) && n(t.total) > 0) p.tests.push({ id: s(t.id), date: day(t.date), score: n(t.score), total: n(t.total) });
	if (typeof raw.lastExport === 'string') p.lastExport = day(raw.lastExport);
	return p;
}

export async function loadProgress(): Promise<Progress> {
	return cleanProgress((await db.meta.get(KEY))?.value);
}

/** Reads, changes and writes the progress in one transaction, so two tabs cannot overwrite each other. */
export function updateProgress<T>(change: (p: Progress) => T): Promise<T> {
	return db.transaction('rw', db.meta, async () => {
		const p = cleanProgress((await db.meta.get(KEY))?.value);
		const out = change(p);
		await db.meta.put({ key: KEY, value: p });
		return out;
	});
}

/** Pure part of the speaking schedule: a pass moves the phrase out, a fail brings it back today. */
export function nextSpoken(prev: Spoken | undefined, pass: boolean, now: Date | number = new Date()): Spoken {
	if (!pass) return { n: 0, due: localDate(now) };
	const count = (prev?.n ?? 0) + 1;
	return { n: count, due: localDate(addDays(now, GAPS[Math.min(count, GAPS.length) - 1]!)) };
}

export const recordSpeak = (id: string, pass: boolean) =>
	updateProgress((p) => {
		p.speak[id] = nextSpoken(p.speak[id], pass);
	});

export const noteMistake = (m: Omit<Mistake, 'date' | 'wrong' | 'right'>) =>
	updateProgress((p) => {
		const old = p.mistakes.find((x) => x.key === m.key);
		if (old) Object.assign(old, m, { date: localDate(), wrong: old.wrong + 1, right: 0 });
		else p.mistakes.unshift({ ...m, date: localDate(), wrong: 1, right: 0 });
		p.mistakes.length = Math.min(p.mistakes.length, MISTAKE_CAP);
	});

/** Drilling a mistake: a hit counts towards knowing it, a miss starts over. Returns true when it is gone. */
export const practiceMistake = (key: string, knew: boolean) =>
	updateProgress((p) => {
		const m = p.mistakes.find((x) => x.key === key);
		if (!m) return true;
		if (!knew) {
			m.wrong++;
			m.right = 0;
			return false;
		}
		if (++m.right < KNOWN_AFTER) return false;
		p.mistakes = p.mistakes.filter((x) => x !== m);
		return true;
	});

export const recordScore = (id: string, score: number, total: number) =>
	updateProgress((p) => {
		p.tests.push({ id, date: localDate(), score, total });
		p.tests = p.tests.slice(-200);
	});

export const markDictated = (id: string) =>
	updateProgress((p) => {
		if (!p.dictated.includes(id)) p.dictated.push(id);
	});

export const markExported = () =>
	updateProgress((p) => {
		p.lastExport = localDate();
	});
