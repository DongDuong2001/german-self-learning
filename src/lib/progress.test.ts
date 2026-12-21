import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { exportBackup, parseImport } from './backup.ts';
import { CATEGORY_EN, EN } from './data/english.ts';
import seed from './data/seed-a1-vocab.json';
import { PRONOUNS, VERBS } from './data/verbs.ts';
import { db, replaceAll } from './db.ts';
import { cleanProgress, GAPS, KNOWN_AFTER, loadProgress, nextSpoken, noteMistake, practiceMistake, recordScore } from './progress.ts';
import { reminderIcs } from './reminder.ts';

const noon = new Date(2026, 0, 10, 12, 0).getTime();

describe('speaking schedule', () => {
	it('spaces passes out and brings a failed phrase back today', () => {
		let s = nextSpoken(undefined, true, noon);
		expect(s).toEqual({ n: 1, due: '2026-01-11' });
		s = nextSpoken(s, true, noon);
		expect(s).toEqual({ n: 2, due: '2026-01-13' });
		for (let i = 0; i < 9; i++) s = nextSpoken(s, true, noon);
		expect(s.due).toBe('2026-02-09'); // capped at 30 days
		expect(GAPS.at(-1)).toBe(30);
		expect(nextSpoken(s, false, noon)).toEqual({ n: 0, due: '2026-01-10' });
	});
});

describe('mistake notebook', () => {
	beforeEach(() => Promise.all([db.meta.clear(), db.vocab.clear(), db.logs.clear()]));
	const m = { key: 'word:1', kind: 'word' as const, prompt: 'cái bàn', answer: 'der Tisch' };

	it('counts repeated misses once and removes an item after three right answers in a row', async () => {
		await noteMistake(m);
		await noteMistake(m);
		expect((await loadProgress()).mistakes).toHaveLength(1);
		expect((await loadProgress()).mistakes[0]!.wrong).toBe(2);
		await practiceMistake(m.key, true);
		await practiceMistake(m.key, true);
		await practiceMistake(m.key, false); // a miss starts the count again
		for (let i = 1; i < KNOWN_AFTER; i++) expect(await practiceMistake(m.key, true)).toBe(false);
		expect(await practiceMistake(m.key, true)).toBe(true);
		expect((await loadProgress()).mistakes).toHaveLength(0);
	});

	it('travels with a backup and survives a restore', async () => {
		await noteMistake(m);
		await recordScore('a1-1:reading', 12, 15);
		const text = JSON.stringify(await exportBackup());
		await db.meta.clear();
		const parsed = parseImport(text);
		expect(parsed.kind === 'backup' && parsed.data.progress?.tests[0]).toMatchObject({ id: 'a1-1:reading', score: 12 });
		if (parsed.kind === 'backup') await replaceAll(parsed.data);
		const p = await loadProgress();
		expect(p.mistakes[0]!.answer).toBe('der Tisch');
		expect(p.tests).toHaveLength(1);
	});

	it('ignores broken progress data instead of crashing', () => {
		const p = cleanProgress({ mistakes: [{ key: 'x' }, 5, null], speak: { a: 'no', b: { n: 2, due: 'soon' } }, tests: [{ id: 't', total: 0 }], dictated: [1, 'ok'] });
		expect(p.mistakes).toEqual([]);
		expect(p.speak.a).toBeUndefined();
		expect(p.speak.b!.n).toBe(2);
		expect(p.tests).toEqual([]);
		expect(p.dictated).toEqual(['ok']);
		expect(cleanProgress('junk').mistakes).toEqual([]);
	});
});

describe('English word area', () => {
	it('explains every seed word and names every category', () => {
		for (const w of seed) {
			const e = EN[w.word];
			expect(e && e[0] && e[1], w.word).toBeTruthy();
			expect(CATEGORY_EN[w.category], w.category).toBeTruthy();
		}
	});
});

describe('verbs', () => {
	it('has six forms for every verb, and the prefix stays in separable ones', () => {
		for (const v of VERBS) {
			expect(v.forms).toHaveLength(PRONOUNS.length);
			expect(v.forms.every(Boolean), v.inf).toBe(true);
		}
		expect(VERBS.find((v) => v.inf === 'aufstehen')!.forms[0]).toBe('stehe auf');
	});
});

describe('daily reminder', () => {
	it('builds a repeating calendar event with an alarm, and rejects a missing time', () => {
		const ics = reminderIcs('19:30', new Date(2026, 0, 10, 12, 0));
		expect(ics).toContain('DTSTART:20260110T193000\r\n');
		expect(ics).toContain('RRULE:FREQ=DAILY');
		expect(ics).toContain('BEGIN:VALARM');
		expect(() => reminderIcs('')).toThrow();
	});
});
