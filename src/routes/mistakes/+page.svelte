<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { KNOWN_AFTER, loadProgress, practiceMistake, type Mistake } from '#lib/progress.ts';
	import { canSpeak, speak, stopSpeaking } from '#lib/tts.ts';

	const KIND: Record<Mistake['kind'], string> = { word: 'Word', phrase: 'Phrase', test: 'Test question', verb: 'Verb form' };
	const ROUND = 10;

	let list = $state<Mistake[]>([]);
	let loaded = $state(false);
	let round = $state<Mistake[]>([]);
	let pos = $state(0);
	let shown = $state(false);
	let gone = $state(0);

	const current = $derived(round[pos]);

	async function refresh() {
		list = (await loadProgress()).mistakes;
		loaded = true;
	}

	function start() {
		// the ones you miss most come first
		round = [...list].sort((a, b) => b.wrong - a.wrong).slice(0, ROUND);
		pos = 0;
		gone = 0;
		shown = false;
	}

	function reveal() {
		shown = true;
		if (current?.say) speak(current.say);
	}

	async function answer(knew: boolean) {
		const m = current;
		if (!m || !shown) return;
		stopSpeaking();
		if (await practiceMistake(m.key, knew)) gone++;
		shown = false;
		if (++pos >= round.length) {
			round = [];
			await refresh();
		}
	}

	function onkeydown(e: KeyboardEvent) {
		if (!current || e.ctrlKey || e.metaKey || e.altKey) return;
		if (e.key === ' ' && !shown) {
			e.preventDefault();
			reveal();
		} else if (shown && (e.key === '1' || e.key === '2')) answer(e.key === '2');
	}

	onMount(refresh);
	onDestroy(stopSpeaking);
</script>

<svelte:window {onkeydown} />

<h1 class="text-4xl">Mistake notebook</h1>
<p class="label mt-2">{list.length} saved · answer one right {KNOWN_AFTER} times in a row and it leaves the notebook</p>

{#if current}
	<section class="mt-10 max-w-2xl" aria-label="Practice">
		<p class="label font-mono">{pos + 1} / {round.length} · {KIND[current.kind]}</p>
		<p class="mt-3 font-serif text-3xl leading-snug sm:text-4xl">{current.prompt}</p>
		{#if shown}
			<div class="mt-6 border-l-2 border-ink pl-4">
				<p class="font-serif text-3xl" lang="de">{current.answer}</p>
				{#if current.note}<p class="mt-2 text-sm text-muted">{current.note}</p>{/if}
				<p class="label mt-2">Right in a row: {current.right} of {KNOWN_AFTER}</p>
			</div>
			<div class="mt-6 flex flex-wrap items-center gap-3">
				<button type="button" class="btn" onclick={() => answer(false)}>Still hard <span class="kbd-hint">1</span></button>
				<button type="button" class="btn btn-solid" onclick={() => answer(true)}>I knew it <span class="kbd-hint">2</span></button>
				{#if current.say}<button type="button" class="btn" disabled={!canSpeak()} onclick={() => speak(current.say!)}>Listen</button>{/if}
			</div>
		{:else}
			<button type="button" class="btn btn-solid mt-6" onclick={reveal}>Show the answer <span class="kbd-hint">Space</span></button>
		{/if}
	</section>
{:else if loaded && !list.length}
	<p class="mt-10 max-w-prose text-muted">Nothing here yet. Cards you fail, test questions you get wrong and phrases you miss are saved automatically.</p>
{:else if loaded}
	<div class="mt-8">
		<button type="button" class="btn btn-solid" onclick={start}>Practise the {Math.min(ROUND, list.length)} hardest</button>
		{#if gone}<p class="mt-3 text-sm text-das" role="status">{gone} left the notebook in the last round.</p>{/if}
	</div>
	<ul class="mt-8 divide-y divide-hairline border-y border-hairline">
		{#each list as m (m.key)}
			<li class="grid gap-x-6 py-3 sm:grid-cols-[8rem_1fr_1fr]">
				<p class="label">{KIND[m.kind]} · missed {m.wrong}×</p>
				<p>{m.prompt}</p>
				<p class="font-serif text-lg" lang="de">{m.answer}</p>
			</li>
		{/each}
	</ul>
{/if}
