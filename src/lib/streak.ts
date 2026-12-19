const key = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/** The last seven local days, oldest first, plus the current run of study days. */
export function streak(times: number[], now = Date.now()) {
	const studied = new Set(times.map((t) => key(new Date(t))));
	const back = (n: number) => {
		const d = new Date(now);
		d.setHours(12, 0, 0, 0);
		d.setDate(d.getDate() - n);
		return d;
	};
	const days = [6, 5, 4, 3, 2, 1, 0].map((n) => {
		const date = back(n);
		return { date, done: studied.has(key(date)) };
	});
	// a day not yet studied does not break the run until it ends
	let n = studied.has(key(back(0))) ? 0 : 1;
	let run = 0;
	while (studied.has(key(back(n++)))) run++;
	return { days, run };
}
