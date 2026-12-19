// SM-2 ease formula, with four buttons and a 10-minute relearning step.
export const RATINGS = ['again', 'hard', 'good', 'easy'] as const;
export type Rating = (typeof RATINGS)[number];

export interface SrsState {
	ease: number;
	/** days; fractions are sub-day steps */
	interval: number;
	reps: number;
	lapses: number;
	/** epoch ms */
	due: number;
}

export const MIN_EASE = 1.3;
const MAX_INTERVAL = 36500;
const DAY = 86_400_000;
const QUALITY: Record<Rating, number> = { again: 2, hard: 3, good: 4, easy: 5 };

export function newSrs(now = Date.now()): SrsState {
	return { ease: 2.5, interval: 0, reps: 0, lapses: 0, due: now };
}

function intervals({ reps, interval, ease }: SrsState): Record<Rating, number> {
	const again = 10 / 1440;
	if (reps === 0) return { again, hard: 0.5, good: 1, easy: 4 };
	if (reps === 1) return { again, hard: 3, good: 6, easy: 8 };
	const hard = Math.max(Math.round(interval * 1.2), Math.floor(interval) + 1);
	const good = Math.max(Math.round(interval * ease), hard + 1);
	const easy = Math.max(Math.round(interval * ease * 1.3), good + 1);
	return { again, hard, good, easy };
}

/** Day-long intervals fall due at local midnight, so "1d" means "tomorrow", not "in 24h". */
function dueAt(now: number, days: number): number {
	if (days < 1) return now + Math.round(days * DAY);
	const d = new Date(now);
	d.setHours(0, 0, 0, 0);
	d.setDate(d.getDate() + days);
	return d.getTime();
}

export function review(card: SrsState, rating: Rating, now = Date.now()): SrsState {
	const q = QUALITY[rating];
	const ease = Math.max(MIN_EASE, card.ease + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
	const interval = Math.min(MAX_INTERVAL, intervals(card)[rating]);
	const failed = rating === 'again';
	return {
		ease,
		interval,
		reps: failed ? 0 : card.reps + 1,
		lapses: card.lapses + (failed ? 1 : 0),
		due: dueAt(now, interval)
	};
}

export function formatInterval(days: number): string {
	if (days < 1 / 24) return `${Math.round(days * 1440)}m`;
	if (days < 1) return `${Math.round(days * 24)}h`;
	if (days < 30) return `${Math.round(days)}d`;
	if (days < 365) return `${+(days / 30).toFixed(1)}mo`;
	return `${+(days / 365).toFixed(1)}y`;
}
