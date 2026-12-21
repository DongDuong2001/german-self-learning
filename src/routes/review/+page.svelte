<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { page } from '$app/state';
	import { loadGoal } from '#lib/goal.ts';
	import { db, rateCard, type Vocab } from '#lib/db.ts';
	import { noteMistake } from '#lib/progress.ts';
	import {
		buildExercise,
		dailyExercise,
		dailyQueue,
		extraRound,
		MODE_TITLE,
		sameText,
		type Exercise,
		type Mode
	} from '#lib/quiz-engine.ts';
	import { formatInterval, intervals, localDate, RATINGS, type Rating } from '#lib/srs.ts';
	import { canSpeak, speak, stopSpeaking } from '#lib/tts.ts';

	const LABEL: Record<Rating, string> = { again: 'Again', hard: 'Hard', good: 'Good', easy: 'Easy' };
	const GENUS_BG = { der: 'bg-(--genus-der)', die: 'bg-(--genus-die)', das: 'bg-(--genus-das)' };

	let queue: Vocab[] = [];
	let pool: Vocab[] = [];
	let history: Mode[] = [];
	let extra = $state(false);
	/** cards finished for good this session */
	let cleared = $state(0);
	let card = $state.raw<Vocab>();
	let exercise = $state.raw<Exercise>({ mode: 'classic' });
	let left = $state(0);
	let turn = $state(0);
	let done = $state(0);
	let loaded = $state(false);
	let flipped = $state(false);
	/** set once a quiz exercise is answered */
	let correct = $state<boolean | null>(null);
	let choice = $state('');
	let typed = $state('');
	/** indexes into the scramble tokens, in tapped order */
	let built = $state<number[]>([]);
	let error = $state('');
	let saving = false;
	let requeue: Vocab | undefined;

	const spoken = $derived(card ? [card.article, card.word].filter(Boolean).join(' ') : '');
	const color = $derived(card?.article ? `genus-${card.article}` : '');
	const answered = $derived(correct !== null);

	function show() {
		card = queue[0];
		left = queue.length;
		turn++;
		flipped = false;
		correct = null;
		choice = typed = error = '';
		built = [];
		requeue = undefined;
		if (!card) return;
		const options = { canSpeak: canSpeak() };
		exercise = extra
			? buildExercise(card, pool, { ...options, history })
			: dailyExercise(card, pool, history, options);
		history.push(exercise.mode);
		if (exercise.mode === 'audio-mcq') speak(spoken);
	}

	async function load(isExtra: boolean) {
		extra = isExtra;
		loaded = false;
		const today = localDate();
		const log = await db.logs.get({ date: today });
		pool = await db.vocab.toArray();
		queue = extra
			? extraRound(pool, loadGoal())
			: dailyQueue(pool, { today, goal: loadGoal(), reviewed: log?.reviewedCount ?? 0 });
		history = [];
		done = cleared = 0;
		loaded = true;
		show();
	}

	// an effect, not afterNavigate: the page mounts after the first navigation has already finished
	const wantsExtra = $derived(page.url.searchParams.has('extra'));
	$effect(() => {
		const isExtra = wantsExtra;
		untrack(() => load(isExtra));
	});
	onDestroy(stopSpeaking);

	async function save(rating: Rating): Promise<boolean> {
		if (!card || saving) return false;
		saving = true;
		try {
			// a failed card goes into the mistake notebook as well as back into this session
			if (rating === 'again')
				noteMistake({ key: `word:${card.id}`, kind: 'word', prompt: card.meaning, answer: `${card.article} ${card.word}`.trim(), note: card.exampleDe, say: card.word }).catch(() => {});
			const next = await rateCard(card.id, rating);
			// a failed card returns at the end of this session
			requeue = rating === 'again' ? next : undefined;
			if (rating !== 'again') done++;
			error = '';
			return true;
		} catch (e) {
			error = `Could not save that answer: ${e instanceof Error ? e.message : e}`;
			return false;
		} finally {
			saving = false;
		}
	}

	function advance() {
		stopSpeaking();
		if (!requeue) cleared++;
		queue = [...queue.slice(1), ...(requeue ? [requeue] : [])];
		show();
	}

	async function rate(rating: Rating) {
		if (flipped && (await save(rating))) advance();
	}

	async function answer(ok: boolean, picked = '') {
		if (answered || !(await save(ok ? 'good' : 'again'))) return;
		choice = picked;
		correct = ok;
		const sentence = exercise.mode === 'scramble' || exercise.mode === 'cloze';
		speak(sentence ? card!.exampleDe : spoken);
	}

	const pickArticle = (a: 'der' | 'die' | 'das') => answer(a === card?.article, a);
	const pickMeaning = (m: string) => answer(m === card?.meaning, m);
	const pickWord = (w: string) => exercise.mode === 'cloze' && answer(sameText(w, exercise.answer), w);

	function tapToken(i: number) {
		if (exercise.mode !== 'scramble' || answered) return;
		built = built.includes(i) ? built.filter((x) => x !== i) : [...built, i];
		const { tokens } = exercise;
		// shortcut: only the example's own order counts, although German often allows another one
		if (built.length === tokens.length) answer(built.map((x) => tokens[x]).join(' ') === exercise.answer);
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || !card) return;
		const t = e.target as HTMLElement;
		if (t.closest('input, textarea, select, dialog')) return;
		const n = +e.key - 1;
		if (e.code === 'Space') {
			if (t.closest('button, a')) return; // Space keeps its native job on a focused control
			e.preventDefault();
			if (answered) advance();
			else if (exercise.mode === 'classic') flipped = !flipped;
		} else if (e.key.toLowerCase() === 'a') {
			// in the other modes the audio would give the answer away before answering
			if (answered || exercise.mode === 'classic' || exercise.mode === 'audio-mcq') speak(spoken);
		} else if (e.key === 'Backspace' && exercise.mode === 'scramble' && !answered) {
			built = built.slice(0, -1);
		} else if (n >= 0 && n <= 3) {
			if (exercise.mode === 'classic') rate(RATINGS[n]);
			else if (exercise.mode === 'genus' && n < 3) pickArticle((['der', 'die', 'das'] as const)[n]);
			else if (exercise.mode === 'audio-mcq' && exercise.options[n]) pickMeaning(exercise.options[n]);
			else if (exercise.mode === 'cloze' && exercise.options[n]) pickWord(exercise.options[n]);
		}
	}
</script>

<svelte:window {onkeydown} />

<h1 class="sr-only">Review</h1>

{#snippet details(w: Vocab)}
	{#if w.article}
		<p class="rounded-md px-2 py-0.5 font-mono text-xs uppercase badge-{w.article}">{w.article}</p>
	{/if}
	<p class="word mt-3 {color}" lang="de">{spoken}</p>
	{#if w.plural}<p class="mt-2 font-mono text-sm text-muted" lang="de">Pl. {w.plural}</p>{/if}
	<p class="mt-4 text-xl" lang="vi">{w.meaning}</p>
	{#if w.exampleDe}
		<div class="mt-5 w-full border-t border-hairline pt-4">
			<p class="font-serif text-xl" lang="de">{w.exampleDe}</p>
			<p class="mt-1 text-sm text-muted" lang="vi">{w.exampleVi}</p>
		</div>
	{/if}
{/snippet}

{#snippet option(label: string, n: number, isRight: boolean, pick: () => void, lang: string)}
	<button
		type="button"
		class="flex min-h-14 items-center gap-3 rounded-md border px-4 py-3 text-left {answered && isRight
			? 'border-das font-bold text-das'
			: answered && choice === label
				? 'border-die text-die'
				: 'border-hairline bg-card'}"
		disabled={answered}
		onclick={pick}
	>
		<kbd class="kbd-hint max-sm:hidden">{n + 1}</kbd>
		<span {lang}>{label}</span>
		{#if answered && isRight}<span class="ml-auto">✓</span>{:else if answered && choice === label}<span class="ml-auto">✗</span>{/if}
	</button>
{/snippet}

{#if !loaded}
	<p class="label" role="status">Shuffling…</p>
{:else if !card}
	<section class="py-20 text-center">
		<p class="font-serif text-5xl" lang="de">Fertig.</p>
		<p class="mt-3 text-muted">{done ? `${done} ${done === 1 ? 'card' : 'cards'} reviewed.` : 'Nothing is due right now.'}</p>
		<a href="/" class="btn mt-8 inline-block">Back to the desk</a>
	</section>
{:else}
	<div class="mx-auto max-w-2xl">
		<progress class="progress" max={cleared + left} value={cleared} aria-label="Session progress"></progress>
		<p class="label mt-2" role="status">{left} left · {extra ? 'Extra drill' : card.level} · {MODE_TITLE[exercise.mode]}</p>

		{#key turn}
			{#if exercise.mode === 'classic'}
				<div class="stage mt-4">
					<div class={['card', { flipped }]}>
						<!-- the whole face is the button, so a tap anywhere flips -->
						<button type="button" class="face rounded-lg border border-hairline bg-card" inert={flipped} onclick={() => (flipped = true)}>
							<span class="word" lang="de">{card.word}</span>
							<span class="label mt-10">Tap or press Space to flip</span>
						</button>
						<div class="face back rounded-lg border border-hairline bg-card" inert={!flipped}>
							{@render details(card)}
						</div>
					</div>
				</div>
			{:else}
				<section class="mt-4 rounded-lg border border-hairline bg-card px-5 py-8 text-center">
					{#if exercise.mode === 'genus'}
						<p class="word" lang="de">{card.word}</p>
						<p class="mt-2 text-muted" lang="vi">{card.meaning}</p>
					{:else if exercise.mode === 'audio-mcq'}
						<button type="button" class="btn px-8 py-5 text-lg" onclick={() => speak(spoken)}>▶ Play again <kbd class="kbd-hint max-sm:hidden">A</kbd></button>
					{:else if exercise.mode === 'scramble'}
						<p class="text-muted" lang="vi">{card.exampleVi}</p>
						<div class="mt-5 flex min-h-16 flex-wrap justify-center gap-2 border-b border-ink pb-3" role="group" aria-label="Your sentence">
							{#each built as i (i)}
								<button type="button" class="token" lang="de" disabled={answered} onclick={() => tapToken(i)}>{exercise.tokens[i]}</button>
							{/each}
						</div>
						<div class="mt-4 flex flex-wrap justify-center gap-2">
							{#each exercise.tokens as token, i (i)}
								<button type="button" class="token {built.includes(i) ? 'invisible' : ''}" lang="de" disabled={answered} onclick={() => tapToken(i)}>{token}</button>
							{/each}
						</div>
					{:else}
						<p class="font-serif text-3xl" lang="de">{exercise.before}<span class="inline-block min-w-24 border-b-2 border-ink">{answered ? exercise.answer : ' '}</span>{exercise.after}</p>
						<p class="mt-3 text-muted" lang="vi">{card.exampleVi} · <em>{card.meaning}</em></p>
						<form class="mx-auto mt-5 flex max-w-sm gap-3" onsubmit={(e) => { e.preventDefault(); if (typed.trim()) pickWord(typed.trim()); }}>
							<input class="field text-lg" lang="de" aria-label="Type the missing word" bind:value={typed} readonly={answered} autocomplete="off" autocapitalize="off" spellcheck="false" />
							<button type="submit" class="btn" disabled={answered}>Check</button>
						</form>
					{/if}
				</section>

				{#if exercise.mode === 'genus'}
					<div class="mt-4 grid grid-cols-3 gap-3">
						{#each ['der', 'die', 'das'] as const as a (a)}
							<button
								type="button"
								class="min-h-20 rounded-md font-serif text-3xl text-paper {GENUS_BG[a]} {answered && a !== card.article ? 'opacity-30' : ''} {answered && a === choice ? 'ring-2 ring-ink ring-offset-2 ring-offset-paper' : ''}"
								disabled={answered}
								onclick={() => pickArticle(a)}
							>{a}</button>
						{/each}
					</div>
				{:else if exercise.mode === 'audio-mcq'}
					<div class="mt-4 grid gap-2 sm:grid-cols-2">
						{#each exercise.options as m, i (m)}
							{@render option(m, i, m === card.meaning, () => pickMeaning(m), 'vi')}
						{/each}
					</div>
				{:else if exercise.mode === 'cloze'}
					<div class="mt-4 grid grid-cols-2 gap-2">
						{#each exercise.options as w, i (w)}
							{@render option(w, i, sameText(w, exercise.answer), () => pickWord(w), 'de')}
						{/each}
					</div>
				{/if}

				{#if answered}
					<div class="mt-6 flex flex-col items-center border-y py-5 text-center {correct ? 'border-das' : 'border-die'}">
						<p role="status" class="mb-3 font-semibold {correct ? 'text-das' : 'text-die'}">{correct ? '✓ Richtig' : '✗ Not quite, this card comes back'}</p>
						{@render details(card)}
					</div>
				{/if}
			{/if}
		{/key}

		<div class="sticky bottom-0 max-sm:bottom-(--tabbar) -mx-5 mt-6 border-t border-hairline bg-paper px-5 py-3 sm:pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:mx-0 sm:px-0">
			{#if exercise.mode === 'classic'}
				<div class="grid grid-cols-4 gap-px overflow-hidden rounded-md border border-hairline bg-hairline" role="group" aria-label="Rate your recall">
					{#each RATINGS as rating, i (rating)}
						<button type="button" class="flex min-h-16 flex-col items-center justify-center gap-0.5 bg-card hover:bg-elevated disabled:opacity-40" disabled={!flipped} onclick={() => rate(rating)}>
							<span class="text-sm font-semibold">{LABEL[rating]}</span>
							<span class="font-mono text-xs text-muted">{formatInterval(intervals(card)[rating])}</span>
							<kbd class="kbd-hint max-sm:hidden">{i + 1}</kbd>
						</button>
					{/each}
				</div>
				<button type="button" class="btn mt-3 min-h-11 w-full" disabled={!canSpeak()} onclick={() => speak(spoken)}>Play audio <kbd class="kbd-hint max-sm:hidden">A</kbd></button>
			{:else if answered}
				<button type="button" class="btn btn-solid min-h-14 w-full" onclick={advance} {@attach (node) => node.focus({ preventScroll: true })}>
					Next <kbd class="font-mono text-xs opacity-60 max-sm:hidden">Space</kbd>
				</button>
			{:else}
				<button type="button" class="btn min-h-12 w-full" onclick={() => answer(false)}>I don't know</button>
			{/if}
			<p role="alert" class="text-sm text-die">{error}</p>
		</div>
	</div>
{/if}

<style>
	.progress {
		display: block;
		width: 100%;
		height: 2px;
		appearance: none;
		border: 0;
		background: var(--border-hairline);
	}
	.progress::-webkit-progress-bar {
		background: var(--border-hairline);
	}
	.progress::-webkit-progress-value {
		background: var(--ink-primary);
	}
	.progress::-moz-progress-bar {
		background: var(--ink-primary);
	}
	.stage {
		perspective: 1400px;
	}
	.card {
		display: grid;
		transform-style: preserve-3d;
		transition: transform 0.45s cubic-bezier(0.3, 0.7, 0.2, 1);
	}
	.card.flipped {
		transform: rotateY(180deg);
	}
	/* both faces share one cell, so the card is as tall as the longer side */
	.face {
		grid-area: 1 / 1;
		display: flex;
		min-height: 20rem;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 2rem 1.25rem;
		text-align: center;
		backface-visibility: hidden;
	}
	.back {
		transform: rotateY(180deg);
	}
	.word {
		max-width: 100%;
		font-family: var(--font-serif);
		font-size: clamp(2.5rem, 10vw, 5rem);
		line-height: 1.05;
		overflow-wrap: anywhere;
		hyphens: auto;
	}
	.token {
		min-height: 2.75rem;
		border: 1px solid var(--border-hairline);
		border-radius: 0.375rem;
		background: var(--bg-elevated);
		padding: 0.25rem 0.9rem;
		font-family: var(--font-serif);
		font-size: 1.5rem;
	}
</style>
