import { describe, expect, it } from 'vitest';
import { compare } from './speech.ts';
import { PHRASES, TOPICS } from './data/speaking.ts';

describe('speaking phrases', () => {
	it('has over 200 unique phrases, 15 in each topic', () => {
		expect(PHRASES.length).toBeGreaterThan(200);
		expect(new Set(PHRASES.map((p) => p.id)).size).toBe(PHRASES.length);
		expect(new Set(PHRASES.map((p) => p.de)).size).toBe(PHRASES.length);
		for (const t of TOPICS) expect(PHRASES.filter((p) => p.topic === t.id)).toHaveLength(15);
		for (const p of PHRASES) expect(p.de && p.vi, p.id).toBeTruthy();
	});
});

describe('compare', () => {
	it('passes the exact phrase, ignoring case, punctuation and ß/ss', () => {
		expect(compare('Ich heiße Anna.', 'ich heisse anna').pass).toBe(true);
	});
	it('reads digits as the number words', () => {
		expect(compare('Es ist acht Uhr.', 'Es ist 8 Uhr').score).toBe(1);
	});
	it('marks the words that were missed or wrong', () => {
		const r = compare('Ich trinke Kaffee mit Milch', 'ich trinke Tee mit Milch');
		expect(r.words.map((w) => w.ok)).toEqual([true, true, false, true, true]);
		expect(r.score).toBeCloseTo(0.8);
		expect(r.pass).toBe(true);
		expect(compare('Guten Morgen', 'Guten Abend').pass).toBe(false);
	});
	it('fails on silence and on extra words that do not replace anything', () => {
		expect(compare('Wie bitte?', '').score).toBe(0);
		expect(compare('Wie bitte?', 'Wie bitte noch einmal').score).toBe(1);
	});
});
