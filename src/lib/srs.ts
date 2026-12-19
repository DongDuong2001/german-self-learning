// SM-2 ease formula with four buttons, scheduled in whole local days.
export const RATINGS = ['again', 'hard', 'good', 'easy'] as const;
export type Rating = (typeof RATINGS)[number];

export interface SrsState {
	easeFactor: number;
	/** days; 0 = again today */
	interval: number;
	repetition: number;
	/** local YYYY-MM-DD */
	nextReview: string;
}

export const MIN_EASE = 1.3;
const MAX_INTERVAL = 36500;
const QUALITY: Record<Rating, number> = { again: 2, hard: 3, good: 4, easy: 5 };

export const localDate = (d: Date | number = new Date()) => {
	const x = new Date(d);
	const pad = (n: number) => String(n).padStart(2, '0');
	return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
};

export function addDays(now: Date | number, days: number): Date {
	const d = new Date(now);
	d.setHours(12, 0, 0, 0); // noon keeps daylight saving from shifting the date
	d.setDate(d.getDate() + days);
	return d;
}

export function newSrs(now: Date | number = new Date()): SrsState {
	return { easeFactor: 2.5, interval: 0, repetition: 0, nextReview: localDate(now) };
}

export function intervals({ repetition, interval, easeFactor }: SrsState): Record<Rating, number> {
	if (repetition === 0) return { again: 0, hard: 1, good: 2, easy: 4 };
	if (repetition === 1) return { again: 0, hard: 3, good: 6, easy: 8 };
	const hard = Math.max(Math.round(interval * 1.2), interval + 1);
	const good = Math.max(Math.round(interval * easeFactor), hard + 1);
	const easy = Math.max(Math.round(interval * easeFactor * 1.3), good + 1);
	return { again: 0, hard, good, easy };
}

export function review(card: SrsState, rating: Rating, now: Date | number = new Date()): SrsState {
	const q = QUALITY[rating];
	const easeFactor = Math.max(MIN_EASE, card.easeFactor + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
	const interval = Math.min(MAX_INTERVAL, intervals(card)[rating]);
	return {
		easeFactor,
		interval,
		repetition: rating === 'again' ? 0 : card.repetition + 1,
		nextReview: localDate(addDays(now, interval))
	};
}

export function formatInterval(days: number): string {
	if (days === 0) return 'today';
	if (days < 30) return `${days}d`;
	if (days < 365) return `${+(days / 30).toFixed(1)}mo`;
	return `${+(days / 365).toFixed(1)}y`;
}
