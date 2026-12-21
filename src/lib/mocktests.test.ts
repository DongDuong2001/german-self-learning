import { expect, it } from 'vitest';
import { matches, TESTS } from './data/mocktests.ts';
import { READING } from './data/reading.ts';

it('has complete tests with valid answer keys', () => {
	for (const t of TESTS) {
		expect(t.listening.map((p) => p.items.length)).toEqual([6, 4, 5]);
		expect(t.reading.map((p) => p.items.length)).toEqual([5, 5, 5]);
		expect(t.form.fields).toHaveLength(5);
		for (const item of [...t.listening, ...t.reading].flatMap((p) => p.items))
			expect(item.options[item.answer], item.q).toBeDefined();
		for (const item of t.listening.flatMap((p) => p.items)) expect(item.audio, item.q).toBeTruthy();
	}
});

it('accepts form answers regardless of case and spacing', () => {
	expect(matches('  am   ABEND ', ['Abend', 'am Abend'])).toBe(true);
	expect(matches('', ['ja'])).toBe(false);
});

it('has 20 reading exercises with a text and a valid key for every question', () => {
	expect(READING).toHaveLength(20);
	for (const p of READING) {
		expect(p.text, p.title).toBeTruthy();
		expect(p.items, p.title).toHaveLength(4);
		for (const item of p.items) expect(item.options[item.answer], item.q).toBeDefined();
	}
});
