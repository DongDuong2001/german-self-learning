import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { exportBackup, parseBackup, restoreBackup } from './backup.ts';
import { db, dueCards, rateCard, seedIfEmpty } from './db.ts';
import { fold } from './fold.ts';
import { MIN_EASE, newSrs, RATINGS, review } from './srs.ts';
import { streak } from './streak.ts';

const now = new Date(2026, 0, 10, 22, 0).getTime();

describe('srs', () => {
	it('orders the four intervals as a card matures', () => {
		let card = newSrs(now);
		for (let n = 0; n < 6; n++) {
			const [a, h, g, e] = RATINGS.map((r) => review(card, r, now).interval);
			expect(a < h && h < g && g < e).toBe(true);
			card = review(card, 'good', now);
		}
	});
	it('makes "1d" due at the next local midnight', () => {
		expect(review(newSrs(now), 'good', now).due).toBe(new Date(2026, 0, 11).getTime());
	});
	it('resets on Again and never drops ease below the floor', () => {
		let card = review(review(newSrs(now), 'good', now), 'good', now);
		for (let n = 0; n < 20; n++) card = review(card, 'again', now);
		expect(card).toMatchObject({ reps: 0, ease: MIN_EASE, lapses: 20, due: now + 600_000 });
	});
});

describe('db and backup', () => {
	beforeEach(async () => {
		await Promise.all([db.vocab.clear(), db.grammar.clear(), db.logs.clear()]);
	});

	it('seeds once, with valid rows', async () => {
		await Promise.all([seedIfEmpty(), seedIfEmpty()]);
		const backup = await exportBackup();
		expect(backup.vocab.length).toBeGreaterThan(40);
		expect(parseBackup(JSON.stringify(backup)).vocab).toEqual(backup.vocab);
	});
	it('rates a card, logs it and takes it out of the due list', async () => {
		await seedIfEmpty();
		const [first] = await dueCards();
		await rateCard(first.id, 'good');
		expect((await dueCards()).some((c) => c.id === first.id)).toBe(false);
		expect(await db.logs.count()).toBe(1);
	});
	it('rejects bad files', () => {
		for (const bad of ['nope', 'null', '{}', '{"app":"werkbuch","version":1,"vocab":[{}],"grammar":[],"logs":[]}'])
			expect(() => parseBackup(bad)).toThrow();
	});
	it('keeps old data when a restore fails half way', async () => {
		await seedIfEmpty();
		const backup = await exportBackup();
		const broken = { ...backup, vocab: [backup.vocab[0], backup.vocab[0]] };
		await expect(restoreBackup(broken)).rejects.toThrow();
		expect(await db.vocab.count()).toBe(backup.vocab.length);
	});
});

it('counts a streak that is still open today', () => {
	const day = 86_400_000;
	const s = streak([now - day, now - 2 * day, now - 4 * day], now);
	expect(s.run).toBe(2);
	expect(s.days.filter((d) => d.done)).toHaveLength(3);
});

it('folds tone marks and umlauts', () => {
	expect(fold('Đường Äpfel')).toBe('duong apfel');
});
