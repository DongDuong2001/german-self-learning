<script lang="ts">
	import seed from '#lib/data/seed-a1-vocab.json';
	import { CATEGORY_EN, EN } from '#lib/data/english.ts';
	import { fold } from '#lib/fold.ts';
	import { canSpeak, speak } from '#lib/tts.ts';

	const WORDS = seed.map((w) => ({ ...w, en: EN[w.word] }));

	let topic = $state('all');
	let q = $state('');
	/** self-test: the English is hidden until you tap it */
	let hide = $state(false);
	let shown = $state<string[]>([]);

	const list = $derived(
		WORDS.filter((w) => (topic === 'all' || w.category === topic) && (!q.trim() || fold(`${w.word} ${w.en?.[0] ?? ''}`).includes(fold(q))))
	);
	const label = (w: (typeof WORDS)[number]) => `${w.article} ${w.word}`.trim();
	const open = (w: (typeof WORDS)[number]) => !hide || shown.includes(w.word);
	const toggle = (w: string) => (shown = shown.includes(w) ? shown.filter((x) => x !== w) : [...shown, w]);
</script>

<h1 class="text-4xl" lang="en">Words in English</h1>
<p class="label mt-2" lang="en">{WORDS.length} A1 words · the meaning, an example and a tip, all in English</p>

<div class="mt-6 flex flex-wrap items-center gap-3" lang="en">
	<input class="field max-w-xs" type="search" placeholder="Search German or English" aria-label="Search words" bind:value={q} />
	<label class="flex items-center gap-2 text-sm">
		<input type="checkbox" bind:checked={hide} onchange={() => (shown = [])} />
		Hide the English (test yourself)
	</label>
</div>

<div class="mt-4 flex gap-2 max-sm:-mx-4 max-sm:overflow-x-auto max-sm:px-4 max-sm:pb-2 sm:flex-wrap" role="group" aria-label="Choose a topic" lang="en">
	<button type="button" class="btn shrink-0 aria-pressed:bg-ink aria-pressed:text-paper" aria-pressed={topic === 'all'} onclick={() => (topic = 'all')}>All</button>
	{#each Object.entries(CATEGORY_EN) as [id, name] (id)}
		<button type="button" class="btn shrink-0 aria-pressed:bg-ink aria-pressed:text-paper" aria-pressed={topic === id} onclick={() => (topic = id)}>{name}</button>
	{/each}
</div>

<p class="label mt-6" role="status" lang="en">{list.length} {list.length === 1 ? 'word' : 'words'}</p>

<ul class="mt-2 divide-y divide-hairline border-y border-hairline">
	{#each list as w (w.word)}
		<li class="grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[14rem_1fr]">
			<div>
				<p class="font-serif text-3xl leading-tight {w.article ? `genus-${w.article}` : ''}" lang="de">{label(w)}</p>
				{#if w.plural}<p class="label mt-1" lang="de">{w.plural}</p>{/if}
				<button type="button" class="btn mt-2" disabled={!canSpeak()} onclick={() => speak(w.word)} aria-label="Play {w.word}">Listen</button>
			</div>
			<div lang="en">
				{#if open(w)}
					<p class="text-lg font-semibold">{w.en?.[0] ?? w.meaning}</p>
				{:else}
					<button type="button" class="btn" onclick={() => toggle(w.word)}>Show the English</button>
				{/if}
				<p class="mt-2 font-serif text-lg" lang="de">{w.exampleDe}</p>
				{#if open(w) && w.en}
					<p class="text-muted">{w.en[1]}</p>
					{#if w.en[2]}<p class="mt-2 border-l-2 border-hairline pl-3 text-sm">{w.en[2]}</p>{/if}
				{/if}
			</div>
		</li>
	{/each}
</ul>
