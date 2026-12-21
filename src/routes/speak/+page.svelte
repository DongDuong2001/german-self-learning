<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { PHRASES, TOPICS } from '#lib/data/speaking.ts';
	import { canListen, compare, listen, stopListening, type Result } from '#lib/speech.ts';
	import { canSpeak, speak, stopSpeaking } from '#lib/tts.ts';

	const KEY = 'speakDone';
	const ERRORS: Record<string, string> = {
		'not-allowed': 'The microphone is blocked. Allow it in the address bar, then try again.',
		'service-not-allowed': 'The microphone is blocked. Allow it in the address bar, then try again.',
		'audio-capture': 'No microphone found.',
		network: 'The browser\u2019s speech service needs an internet connection.'
	};

	let topic = $state('all');
	let pos = $state(0);
	let listening = $state(false);
	let heard = $state('');
	let result = $state<Result | null>(null);
	let error = $state('');
	let supported = $state(true);
	/** ids of phrases said well enough at least once, kept on this device */
	let done = $state<string[]>([]);

	const list = $derived(topic === 'all' ? PHRASES : PHRASES.filter((p) => p.topic === topic));
	const phrase = $derived(list[pos]!);
	const count = (id: string) => (id === 'all' ? PHRASES : PHRASES.filter((p) => p.topic === id)).filter((p) => done.includes(p.id)).length;

	onMount(() => {
		supported = canListen();
		try {
			done = JSON.parse(localStorage.getItem(KEY) ?? '[]');
		} catch {
			done = [];
		}
	});
	onDestroy(() => {
		stopListening();
		stopSpeaking();
	});

	function reset() {
		stopListening();
		stopSpeaking();
		heard = error = '';
		result = null;
	}
	const go = (n: number) => {
		reset();
		pos = (pos + n + list.length) % list.length;
	};
	const pick = (id: string) => {
		reset();
		topic = id;
		pos = 0;
	};

	async function mic() {
		if (listening) return stopListening();
		reset();
		const p = phrase;
		listening = true;
		try {
			const tries = (await listen()).map((t) => ({ t, r: compare(p.de, t) }));
			if (p !== phrase) return; // moved on while listening
			const best = tries.sort((a, b) => b.r.score - a.r.score)[0];
			if (!best) error = 'I heard nothing. Move closer to the microphone and try again.';
			else {
				heard = best.t;
				result = best.r;
				if (best.r.pass && !done.includes(p.id)) {
					done = [...done, p.id];
					localStorage.setItem(KEY, JSON.stringify(done));
				}
			}
		} catch (e) {
			error = ERRORS[(e as Error).message] ?? `The microphone failed (${(e as Error).message}).`;
		} finally {
			listening = false;
		}
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLElement && e.target.closest('input, textarea, select, dialog')) return;
		const k = e.key.toLowerCase();
		if (k === 'm') mic();
		else if (k === 'a') speak(phrase.de);
		else if (k === 'arrowright') go(1);
		else if (k === 'arrowleft') go(-1);
	}
</script>

<svelte:window {onkeydown} />

<h1 class="text-4xl">Sprechen</h1>
<p class="label mt-2">
	{done.length} of {PHRASES.length} phrases said well · speak into the microphone and the app checks your words
</p>

{#if !supported}
	<p class="mt-6 max-w-prose border border-hairline bg-elevated p-4 leading-relaxed" role="alert">
		This browser cannot listen. Open the app in Chrome, Edge or Safari to practise speaking. You can still hear each phrase here.
	</p>
{/if}

<!-- one scrolling row on phones so the phrase stays on screen -->
<div class="mt-6 flex gap-2 max-sm:-mx-4 max-sm:overflow-x-auto max-sm:px-4 max-sm:pb-2 sm:flex-wrap" role="group" aria-label="Choose a topic">
	<button type="button" class="btn shrink-0 aria-pressed:bg-ink aria-pressed:text-paper" aria-pressed={topic === 'all'} onclick={() => pick('all')}>
		Alle <span class="font-mono text-xs">{count('all')}/{PHRASES.length}</span>
	</button>
	{#each TOPICS as t (t.id)}
		<button type="button" lang="de" class="btn shrink-0 aria-pressed:bg-ink aria-pressed:text-paper" aria-pressed={topic === t.id} onclick={() => pick(t.id)}>
			{t.de} <span class="font-mono text-xs">{count(t.id)}/15</span>
		</button>
	{/each}
</div>

<section class="mt-10 max-w-2xl" aria-label="Phrase to say">
	<p class="label font-mono">{pos + 1} / {list.length}{done.includes(phrase.id) ? ' · said well' : ''}</p>
	<p class="mt-3 font-serif text-4xl leading-tight sm:text-5xl" lang="de">{phrase.de}</p>
	<p class="mt-3 text-lg text-muted" lang="vi">{phrase.vi}</p>

	<div class="mt-8 flex flex-wrap items-center gap-3">
		<button type="button" class="btn bg-ink text-paper" disabled={!supported} aria-pressed={listening} onclick={mic}>
			{listening ? 'Listening… tap to stop' : 'Speak'} <span class="kbd-hint">M</span>
		</button>
		<button type="button" class="btn" disabled={!canSpeak()} onclick={() => speak(phrase.de)}>Listen <span class="kbd-hint">A</span></button>
		<button type="button" class="btn" onclick={() => go(-1)} aria-label="Previous phrase">← <span class="kbd-hint">←</span></button>
		<button type="button" class="btn" onclick={() => go(1)} aria-label="Next phrase">Next → <span class="kbd-hint">→</span></button>
	</div>

	<div aria-live="polite" class="mt-8">
		{#if error}
			<p class="max-w-prose" role="alert">{error}</p>
		{:else if result}
			<p class="font-serif text-3xl leading-snug" lang="de">
				{#each result.words as w, i (i)}<span class={w.ok ? 'genus-das' : 'genus-die underline decoration-2'}>{w.text}</span>{' '}{/each}
			</p>
			<p class="mt-3 font-mono text-sm">
				{Math.round(result.score * 100)}% · {result.pass ? 'Gut gesprochen!' : 'Try again: say the red words clearly.'}
			</p>
			<p class="mt-1 text-sm text-muted">I heard: <span lang="de">{heard}</span></p>
		{/if}
	</div>
</section>

<p class="label mt-12 max-w-prose">
	Chrome and Edge send your voice to their speech service, so you need an internet connection. Nothing is saved except which phrases you passed.
</p>
