import { GOALS } from './quiz-engine.ts';

export function loadGoal(): number {
	try {
		const n = Number(localStorage.getItem('dailyGoal'));
		return (GOALS as readonly number[]).includes(n) ? n : 20;
	} catch {
		return 20;
	}
}

export function saveGoal(goal: number) {
	try {
		localStorage.setItem('dailyGoal', String(goal));
	} catch {
		// private mode: the choice just lasts for this visit
	}
}
