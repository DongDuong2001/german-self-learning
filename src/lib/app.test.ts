import 'fake-indexeddb/auto';
import { Dexie } from 'dexie';
import { beforeEach, describe, expect, it } from 'vitest';
import { exportBackup, parseImport } from './backup.ts';
import { addWords, db, dueCards, initDb, rateCard, replaceAll, seedIfEmpty } from './db.ts';
import seed from './data/seed-a1.json';
import { fold } from './fold.ts';
import { renderMarkdown } from './markdown.ts';
import { buildExercise, sameText, tokenize, type Mode } from './quiz-engine.ts';
import { MIN_EASE, newSrs, RATINGS, review } from './srs.ts';
import { streak } from './streak.ts';

const now = new Date(2026, 0, 10, 22, 0).getTime();
const clear = () => Promise.all([db.vocab.clear(), db.grammar.clear(), db.logs.clear(), db.meta.clear()]);

describe('srs', () => {
	it('orders the four intervals as a card matures', () => {
		let card = newSrs(now);
		for (let n = 0; n < 6; n++) {
			const [a, h, g, e] = RATINGS.map((r) => review(card, r, now).interval);
			expect(a < h && h < g && g < e).toBe(true);
			card = review(card, 'good', now);
		}
	});
	it('schedules by local date and resets on Again', () => {
		expect(review(newSrs(now), 'good', now).nextReview).toBe('2026-01-12');
		let card = review(review(newSrs(now), 'good', now), 'good', now);
		for (let n = 0; n < 20; n++) card = review(card, 'again', now);
		expect(card).toMatchObject({ repetition: 0, easeFactor: MIN_EASE, nextReview: '2026-01-10' });
	});
});

it('seeds 20 words whose 4-7 word example contains the word', () => {
	expect(seed).toHaveLength(20);
	for (const w of seed) {
		const tokens = tokenize(w.exampleDe);
		expect(tokens.length >= 4 && tokens.length <= 7, w.exampleDe).toBe(true);
		expect(tokens, w.exampleDe).toContain(w.word);
	}
});

describe('quiz engine', () => {
	const pool = seed.map((w, i) => ({ ...w, id: i + 1, ...newSrs(now) })) as any[];

	it('always shows new words as flashcards', () => {
		for (let i = 0; i < 20; i++) expect(buildExercise(pool[0], pool).mode).toBe('classic');
	});
	it('offers all five modes with solvable content', () => {
		const card = { ...pool[0], repetition: 2 };
		const seen = new Map<Mode, any>();
		for (let i = 0; i < 300; i++) {
			const ex = buildExercise(card, pool);
			seen.set(ex.mode, ex);
		}
		expect(seen.size).toBe(5);
		expect(new Set(seen.get('audio-mcq').options).size).toBe(4);
		expect(seen.get('audio-mcq').options).toContain(card.meaning);
		expect([...seen.get('scramble').tokens].sort()).toEqual(tokenize(card.exampleDe).sort());
		expect(seen.get('scramble').tokens.join(' ')).not.toBe(seen.get('scramble').answer);
		expect(seen.get('cloze').options).toContain('Tisch');
	});
	it('skips modes a card cannot support', () => {
		const verb = { ...pool[0], article: '', exampleDe: '', repetition: 2 };
		for (let i = 0; i < 50; i++) expect(buildExercise(verb, [], { canSpeak: false }).mode).toBe('classic');
	});
	it('accepts spelled-out umlauts', () => {
		expect(sameText(' schoen', 'schön')).toBe(true);
		expect(sameText('schon', 'schön')).toBe(false);
	});
});

describe('db and import', () => {
	beforeEach(clear);

	it('seeds once and round-trips a backup', async () => {
		await initDb();
		await seedIfEmpty();
		const backup = await exportBackup();
		expect(backup.vocab).toHaveLength(20);
		const parsed = parseImport(JSON.stringify(backup));
		expect(parsed.kind === 'backup' && parsed.data.vocab).toEqual(backup.vocab);
	});
	it('rates a card, counts it once per day and takes it out of the due list', async () => {
		await initDb();
		const [first, second] = await dueCards();
		await rateCard(first.id, 'good');
		await rateCard(second.id, 'good');
		expect((await dueCards()).some((c) => c.id === first.id)).toBe(false);
		expect((await db.logs.toArray()).map((l) => l.reviewedCount)).toEqual([2]);
	});
	it('adds a pasted word list with default scheduling, skipping duplicates', async () => {
		const parsed = parseImport('```json\n[{"word":"Haus","article":"das","meaning":"nhà"}]\n```');
		if (parsed.kind !== 'words') throw new Error('expected words');
		expect(await addWords(parsed.words)).toBe(1);
		expect(await addWords(parsed.words)).toBe(0);
		expect((await db.vocab.toArray())[0]).toMatchObject({ repetition: 0, easeFactor: 2.5, level: 'A1' });
	});
	it('rejects bad files', () => {
		for (const bad of ['nope', 'null', '{}', '[{}]', '{"app":"werkbuch","version":2,"vocab":[{}],"completed":[],"logs":[]}'])
			expect(() => parseImport(bad), bad).toThrow();
	});
	it('keeps old data when a restore fails half way', async () => {
		await initDb();
		const { vocab } = await exportBackup();
		await expect(replaceAll({ vocab: [vocab[0], vocab[0]], completed: [], logs: [] })).rejects.toThrow();
		expect(await db.vocab.count()).toBe(20);
	});
	it('migrates the first release once, keeping progress', async () => {
		const old = new Dexie('werkbuch');
		old.version(1).stores({ vocab: '++id', grammar: 'id', logs: '++id' });
		await old.table('vocab').add({ de: 'Hund', vi: 'chó', genus: 'der', level: 'A1', plural: '', exampleDe: '', exampleVi: '', ease: 2.6, interval: 6, reps: 2, due: now });
		await old.table('grammar').add({ id: 'genus' });
		await old.table('logs').bulkAdd([{ at: now }, { at: now }]);
		old.close();

		await initDb();
		expect(await db.vocab.toArray()).toMatchObject([{ word: 'Hund', article: 'der', repetition: 2, nextReview: '2026-01-10' }]);
		expect((await db.grammar.get({ slug: 'genus' }))?.completed).toBe(1);
		expect(await db.logs.toArray()).toMatchObject([{ date: '2026-01-10', reviewedCount: 2 }]);

		await db.vocab.clear();
		await initDb();
		expect(await db.vocab.where('word').equals('Hund').count()).toBe(0);
		await Dexie.delete('werkbuch');
	});
});

it('counts a streak that is still open today', () => {
	const s = streak(['2026-01-09', '2026-01-08', '2026-01-06'], now);
	expect(s.run).toBe(2);
	expect(s.days.filter((d) => d.done)).toHaveLength(3);
});

it('folds tone marks and umlauts', () => {
	expect(fold('Đường Äpfel')).toBe('duong apfel');
});

it('escapes HTML in notes', () => {
	expect(renderMarkdown('## A <img>\n\n- **b**')).toBe('<h3>A &lt;img&gt;</h3><ul><li><strong>b</strong></li></ul>');
});
