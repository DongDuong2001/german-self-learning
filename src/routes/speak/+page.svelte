<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { PHRASES, TOPICS } from '#lib/data/speaking.ts';
	import { emptyProgress, loadProgress, nextSpoken, noteMistake, updateProgress, type Progress } from '#lib/progress.ts';
	import { canListen, compare, listen, stopListening, type Result } from '#lib/speech.ts';
	import { addDays, localDate } from '#lib/srs.ts';
	import { canSpeak, speak, stopSpeaking } from '#lib/tts.ts';

	const OLD_KEY = 'speakDone';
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
	let prog = $state<Progress>(emptyProgress());
	const today = localDate();

	const passed = (id: string) => (prog.speak[id]?.n ?? 0) > 0;
	/** said before, and its next practice day has come (a failed phrase is due at once) */
	const due = (id: string) => !!prog.speak[id] && prog.speak[id].due <= today;
	const inTopic = (id: string) => (id === 'all' ? PHRASES : id === 'due' ? PHRASES.filter((p) => due(p.id)) : PHRASES.filter((p) => p.topic === id));

	const list = $derived(inTopic(topic));
	const phrase = $derived(list[pos]);
	const total = $derived(PHRASES.filter((p) => passed(p.id)).length);
	const back = (id: string) => {
		const d = prog.speak[id]?.due;
		return d ? Math.max(1, Math.round((Date.parse(d) - Date.parse(today)) / 864e5)) : 1;
	};

	onMount(async () => {
		supported = canListen();
		try {
			// phrases passed before the schedule existed come back after a day
			const old: string[] = JSON.parse(localStorage.getItem(OLD_KEY) ?? '[]');
			if (old.length) {
				await updateProgress((p) => {
					for (const id of old) p.speak[id] ??= { n: 1, due: localDate(addDays(new Date(), 1)) };
				});
				localStorage.removeItem(OLD_KEY);
			}
		} catch {
			// unreadable old list: start fresh
		}
		prog = await loadProgress();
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
		if (list.length) pos = (pos + n + list.length) % list.length;
	};
	const pick = (id: string) => {
		reset();
		topic = id;
		pos = 0;
	};

	async function mic() {
		if (!phrase) return;
		if (listening) return stopListening();
		reset();
		const p = phrase;
		listening = true;
		try {
			const tries = (await listen()).map((t) => ({ t, r: compare(p.de, t) }));
			if (p !== phrase) return; // moved on while listening
			const best = tries.sort((a, b) => b.r.score - a.r.score)[0];
			if (!best) {
				error = 'I heard nothing. Move closer to the microphone and try again.';
				return;
			}
			heard = best.t;
			result = best.r;
			const pass = best.r.pass;
			const next = nextSpoken(prog.speak[p.id], pass);
			prog.speak[p.id] = next;
			await updateProgress((q) => {
				q.speak[p.id] = next;
			});
			if (!pass) await noteMistake({ key: `phrase:${p.id}`, kind: 'phrase', prompt: p.vi, answer: p.de, say: p.de });
		} catch (e) {
			error = ERRORS[(e as Error).message] ?? `The microphone failed (${(e as Error).message}).`;
		} finally {
			listening = false;
		}
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.ctrlKey || e.metaKey || e.altKey || (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, dialog'))) return;
		const k = e.key.toLowerCase();
		if (k === 'm') mic();
		else if (k === 'a' && phrase) speak(phrase.de);
		else if (k === 'arrowright') go(1);
		else if (k === 'arrowleft') go(-1);
	}
</script>

<svelte:window {onkeydown} />

<h1 class="text-4xl">Sprechen</h1>
<p class="label mt-2">
	{total} of {PHRASES.length} phrases said well · speak into the microphone and the app checks your words
</p>

{#if !supported}
	<p class="mt-6 max-w-prose border border-hairline bg-elevated p-4 leading-relaxed" role="alert">
		This browser cannot listen. Open the app in Chrome, Edge or Safari to practise speaking. You can still hear each phrase here.
	</p>
{/if}

<!-- one scrolling row on phones so the phrase stays on screen -->
<div class="mt-6 flex gap-2 max-sm:-mx-4 max-sm:overflow-x-auto max-sm:px-4 max-sm:pb-2 sm:flex-wrap" role="group" aria-label="Choose a topic">
	<button type="button" class="btn shrink-0 aria-pressed:bg-ink aria-pressed:text-paper" aria-pressed={topic === 'due'} onclick={() => pick('due')}>
		Due today <span class="font-mono text-xs">{inTopic('due').length}</span>
	</button>
	<button type="button" class="btn shrink-0 aria-pressed:bg-ink aria-pressed:text-paper" aria-pressed={topic === 'all'} onclick={() => pick('all')}>
		Alle <span class="font-mono text-xs">{total}/{PHRASES.length}</span>
	</button>
	{#each TOPICS as t (t.id)}
		<button type="button" lang="de" class="btn shrink-0 aria-pressed:bg-ink aria-pressed:text-paper" aria-pressed={topic === t.id} onclick={() => pick(t.id)}>
			{t.de} <span class="font-mono text-xs">{inTopic(t.id).filter((p) => passed(p.id)).length}/15</span>
		</button>
	{/each}
</div>

{#if phrase}
	<section class="mt-10 max-w-2xl" aria-label="Phrase to say">
		<p class="label font-mono">
			{pos + 1} / {list.length}{passed(phrase.id) ? ' · said well' : ''}{due(phrase.id) ? ' · due' : ''}
		</p>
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
					{Math.round(result.score * 100)}% · {result.pass ? `Gut gesprochen! It comes back in ${back(phrase.id)} day(s).` : 'Try again: say the red words clearly. It is saved in your mistakes.'}
				</p>
				<p class="mt-1 text-sm text-muted">I heard: <span lang="de">{heard}</span></p>
			{/if}
		</div>
	</section>
{:else}
	<p class="mt-10 max-w-prose text-muted">Nothing is due. Pick a topic and say some phrases; the ones you miss come back here.</p>
{/if}

<p class="label mt-12 max-w-prose">
	Chrome and Edge send your voice to their speech service, so you need an internet connection. Nothing is saved except which phrases you passed.
</p>
