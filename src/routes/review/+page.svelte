<script lang="ts">
	import { onMount } from 'svelte';
	import { dueCards, rateCard, type Vocab } from '#lib/db.ts';
	import { formatInterval, RATINGS, review, type Rating } from '#lib/srs.ts';
	import { canSpeak, speak } from '#lib/tts.ts';

	const TEXT = { der: 'genus-der', die: 'genus-die', das: 'genus-das' };
	const LABEL: Record<Rating, string> = { again: 'Again', hard: 'Hard', good: 'Good', easy: 'Easy' };

	let queue = $state<Vocab[]>([]);
	let loaded = $state(false);
	let flipped = $state(false);
	let hint = $state(false);
	let turn = $state(0);
	let done = $state(0);
	let error = $state('');
	let saving = false;

	const card = $derived(queue[0]);
	const color = $derived(card?.genus ? TEXT[card.genus] : 'text-ink');
	const spoken = $derived(card ? [card.genus, card.de].filter(Boolean).join(' ') : '');

	onMount(async () => {
		queue = await dueCards();
		loaded = true;
	});

	async function rate(rating: Rating) {
		if (!card || !flipped || saving) return;
		saving = true;
		try {
			const next = await rateCard(card.id, rating);
			// a failed card returns at the end of this session
			queue = [...queue.slice(1), ...(next && rating === 'again' ? [next] : [])];
			if (rating !== 'again') done++;
			flipped = false;
			turn++;
			error = '';
		} catch (e) {
			error = `Could not save that rating: ${e instanceof Error ? e.message : e}`;
		} finally {
			saving = false;
		}
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || !card) return;
		const t = e.target as HTMLElement;
		if (t.closest('input, textarea, select, dialog')) return;
		if (e.code === 'Space') {
			if (t.closest('button, a')) return; // Space keeps its native job on a focused control
			e.preventDefault();
			flipped = !flipped;
		} else if (e.key.toLowerCase() === 'a') {
			speak(spoken);
		} else if (['1', '2', '3', '4'].includes(e.key)) {
			rate(RATINGS[+e.key - 1]);
		}
	}
</script>

<svelte:window {onkeydown} />

<h1 class="sr-only">Review</h1>

{#if !loaded}
	<p class="label" role="status">Shuffling…</p>
{:else if !card}
	<section class="py-20 text-center">
		<p class="font-serif text-5xl" lang="de">Fertig.</p>
		<p class="mt-3 text-muted">
			{done ? `${done} ${done === 1 ? 'card' : 'cards'} reviewed.` : 'Nothing is due right now.'}
		</p>
		<a href="/" class="btn mt-8 inline-block">Back to the desk</a>
	</section>
{:else}
	<div class="mx-auto max-w-2xl">
		<div class="flex items-center justify-between gap-4">
			<p class="label" role="status">{queue.length} left · {card.level}</p>
			<label class="label flex items-center gap-2">
				<input type="checkbox" bind:checked={hint} /> Genus hint
			</label>
		</div>

		{#key turn}
			<div class="stage mt-4">
				<div class={['card', { flipped }]}>
					<div class="face rounded-lg border border-hairline bg-card" inert={flipped}>
						<p class="word {hint ? color : ''}" lang="de">{card.de}</p>
						<button type="button" class="btn mt-10" onclick={() => (flipped = true)}>
							Show answer <span class="font-mono text-xs opacity-60">Space</span>
						</button>
					</div>
					<div class="face back rounded-lg border border-hairline bg-card" inert={!flipped}>
						{#if card.genus}
							<p class="rounded-md px-2 py-0.5 font-mono text-xs uppercase badge-{card.genus}">{card.genus}</p>
						{/if}
						<p class="word mt-3 {color}" lang="de">{spoken}</p>
						{#if card.plural}
							<p class="mt-2 font-mono text-sm text-muted" lang="de">Pl. {card.plural}</p>
						{/if}
						<p class="mt-5 text-xl" lang="vi">{card.vi}</p>
						{#if card.exampleDe}
							<div class="mt-6 w-full border-t border-hairline pt-5">
								<p class="font-serif text-lg" lang="de">{card.exampleDe}</p>
								<p class="mt-1 text-sm text-muted" lang="vi">{card.exampleVi}</p>
							</div>
						{/if}
					</div>
				</div>
			</div>
		{/key}

		<div class="mt-4 flex justify-center">
			<button type="button" class="btn" disabled={!canSpeak()} onclick={() => speak(spoken)}>
				Play audio <kbd class="kbd-hint">A</kbd>
			</button>
		</div>
		{#if !canSpeak()}
			<p class="mt-2 text-center text-sm text-muted">This browser cannot speak text aloud.</p>
		{/if}

		<div class="mt-6 grid grid-cols-4 gap-px overflow-hidden rounded-md border border-hairline bg-hairline" role="group" aria-label="Rate your recall">
			{#each RATINGS as rating, i (rating)}
				<button
					type="button"
					class="flex flex-col items-center gap-1 bg-paper py-3 hover:bg-elevated disabled:opacity-40"
					disabled={!flipped}
					onclick={() => rate(rating)}
				>
					<span class="text-sm font-semibold">{LABEL[rating]}</span>
					<span class="font-mono text-xs text-muted">{formatInterval(review(card, rating).interval)}</span>
					<kbd class="kbd-hint">{i + 1}</kbd>
				</button>
			{/each}
		</div>
		<p role="alert" class="mt-3 text-sm text-die">{error}</p>
	</div>
{/if}

<style>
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
		min-height: 22rem;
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
</style>
