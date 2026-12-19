import 'fake-indexeddb/auto';
import { Dexie } from 'dexie';
import { beforeEach, describe, expect, it } from 'vitest';
import { exportBackup, parseImport } from './backup.ts';
import { addWords, db, initDb, rateCard, replaceAll, seedContent } from './db.ts';
import notes from './data/seed-a1-grammar.json';
import seed from './data/seed-a1-vocab.json';
import { fold } from './fold.ts';
import { renderMarkdown } from './markdown.ts';
import { buildExercise, dailyQueue, extraRound, planModes, sameText, tokenize, type Mode } from './quiz-engine.ts';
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

it('seeds 120-150 words in ten categories, each usable for cloze and scramble', () => {
	expect(seed.length >= 120 && seed.length <= 150).toBe(true);
	expect(new Set(seed.map((w) => w.category)).size).toBe(10);
	expect(new Set(seed.map((w) => `${w.article} ${w.word}`)).size).toBe(seed.length);
	for (const w of seed) {
		const tokens = tokenize(w.exampleDe);
		expect(tokens.length >= 4 && tokens.length <= 7, w.exampleDe).toBe(true);
		expect(tokens.map((t) => t.toLowerCase()), w.exampleDe).toContain(w.word.toLowerCase());
	}
});

it('has eight grammar modules whose drills can be solved', () => {
	expect(notes).toHaveLength(8);
	for (const n of notes) {
		expect(n.drills.length >= 3 && n.drills.length <= 5, n.slug).toBe(true);
		for (const d of n.drills) expect(d.options, d.prompt).toContain(d.answer);
	}
});

describe('daily queue', () => {
	const fresh = seed.map((w, i) => ({ ...w, id: i + 1, ...newSrs(now) })) as any[];
	const today = '2026-01-10';

	it('is stable for a day, changes the next, and respects the goal', () => {
		const ids = (day: string, goal = 10, reviewed = 0) => dailyQueue(fresh, { today: day, goal, reviewed }).map((c) => c.id);
		expect(ids(today)).toHaveLength(10);
		expect(ids(today)).toEqual(ids(today));
		expect(ids('2026-01-11')).not.toEqual(ids(today));
		expect(ids(today, 10, 7)).toHaveLength(3);
		expect(ids(today, 10, 30)).toHaveLength(0);
	});
	it('puts every overdue card first, oldest and hardest leading', () => {
		const due = (i: number, nextReview: string, easeFactor: number) => ({ ...fresh[i], repetition: 2, interval: 3, nextReview, easeFactor });
		const vocab = [due(0, '2026-01-09', 2.5), due(1, '2026-01-02', 2.6), due(2, '2026-01-09', 1.4), due(3, '2026-02-01', 2), ...fresh.slice(4)];
		const queue = dailyQueue(vocab, { today, goal: 10, reviewed: 0 });
		expect(queue.slice(0, 3).map((c) => c.id)).toEqual([2, 3, 1]);
		expect(queue).toHaveLength(10);
		expect(queue.some((c) => c.id === 4)).toBe(false);
	});
	it('never plays one mode three times in a row', () => {
		const mixed = fresh.map((c, i) => ({ ...c, repetition: i % 3 }));
		for (const deck of [fresh, mixed]) {
			const modes = planModes(deck, deck, { today });
			modes.forEach((m, i) => expect(i > 1 && m === modes[i - 1] && m === modes[i - 2]).toBe(false));
		}
	});
	it('draws a full extra round without repeats', () => {
		expect(new Set(extraRound(fresh, 20).map((c) => c.id)).size).toBe(20);
	});
});

describe('quiz engine', () => {
	const pool = [...seed].sort((a) => (a.word === 'Tisch' ? -1 : 0)).map((w, i) => ({ ...w, id: i + 1, ...newSrs(now) })) as any[];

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

	it('tops up a smaller notebook once, keeping its schedule', async () => {
		await db.vocab.add({ ...seed.find((w) => w.word === 'Tisch')!, category: '', ...newSrs(now), repetition: 3 } as any);
		await seedContent();
		await seedContent();
		expect(await db.vocab.count()).toBe(seed.length);
		expect(await db.vocab.where('word').equals('Tisch').toArray()).toMatchObject([{ repetition: 3, category: 'nha-cua' }]);
	});
	it('does not reschedule a card answered early', async () => {
		await initDb();
		const [card] = await db.vocab.toArray();
		const first = await rateCard(card.id, 'good');
		expect(await rateCard(card.id, 'easy')).toEqual(first);
	});
	it('seeds once and round-trips a backup', async () => {
		await initDb();
		await seedContent();
		const backup = await exportBackup();
		expect(backup.vocab).toHaveLength(seed.length);
		const parsed = parseImport(JSON.stringify(backup));
		expect(parsed.kind === 'backup' && parsed.data.vocab).toEqual(backup.vocab);
	});
	it('rates a card, counts it once per day and takes it out of the due list', async () => {
		await initDb();
		const [first, second] = await db.vocab.toArray();
		await rateCard(first.id, 'good');
		await rateCard(second.id, 'good');
		expect((await db.vocab.get(first.id))!.nextReview > first.nextReview).toBe(true);
		expect((await db.logs.toArray()).map((l) => l.reviewedCount)).toEqual([2]);
	});
	it('adds a pasted word list with default scheduling, skipping duplicates', async () => {
		const parsed = parseImport('```json\n[{"word":"Zelt","article":"das","meaning":"lều"}]\n```');
		if (parsed.kind !== 'words') throw new Error('expected words');
		expect(await addWords(parsed.words)).toBe(1);
		expect(await addWords(parsed.words)).toBe(0);
		expect((await db.vocab.toArray()).at(-1)).toMatchObject({ repetition: 0, easeFactor: 2.5, level: 'A1' });
	});
	it('rejects bad files', () => {
		for (const bad of ['nope', 'null', '{}', '[{}]', '{"app":"werkbuch","version":2,"vocab":[{}],"completed":[],"logs":[]}'])
			expect(() => parseImport(bad), bad).toThrow();
	});
	it('keeps old data when a restore fails half way', async () => {
		await initDb();
		const { vocab } = await exportBackup();
		await expect(replaceAll({ vocab: [vocab[0], vocab[0]], completed: [], logs: [] })).rejects.toThrow();
		expect(await db.vocab.count()).toBe(seed.length);
	});
	it('migrates the first release once, keeping progress', async () => {
		const old = new Dexie('werkbuch');
		old.version(1).stores({ vocab: '++id', grammar: 'id', logs: '++id' });
		await old.table('vocab').add({ de: 'Hund', vi: 'chó', genus: 'der', level: 'A1', plural: '', exampleDe: '', exampleVi: '', ease: 2.6, interval: 6, reps: 2, due: now });
		await old.table('grammar').add({ id: 'genus' });
		await old.table('logs').bulkAdd([{ at: now }, { at: now }]);
		old.close();

		await initDb();
		expect(await db.vocab.where('word').equals('Hund').toArray()).toMatchObject([{ word: 'Hund', article: 'der', repetition: 2, nextReview: '2026-01-10' }]);
		expect((await db.grammar.get({ slug: 'genus-nomen' }))?.completed).toBe(1);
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
	expect(renderMarkdown('## A <img>\n- **`b*`**\n\n| h |\n|---|\n| c |')).toBe('<h3>A &lt;img&gt;</h3><ul><li><strong><code>b*</code></strong></li></ul><table><thead><tr><th>h</th></tr></thead><tbody><tr><td>c</td></tr></tbody></table>');
});
