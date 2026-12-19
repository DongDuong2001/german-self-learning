import { addDays, localDate } from './srs.ts';

/** The last seven local days, oldest first, plus the current run of study days. */
export function streak(dates: string[], now = Date.now()) {
	const studied = new Set(dates);
	const has = (back: number) => studied.has(localDate(addDays(now, -back)));
	const days = [6, 5, 4, 3, 2, 1, 0].map((n) => ({ date: addDays(now, -n), done: has(n) }));
	// a day not yet studied does not break the run until it ends
	let n = has(0) ? 0 : 1;
	let run = 0;
	while (has(n++)) run++;
	return { days, run };
}
