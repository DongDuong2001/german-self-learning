import { expect, it } from 'vitest';
import { matches, TESTS } from './data/mocktests.ts';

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
