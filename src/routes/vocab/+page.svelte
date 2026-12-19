<script lang="ts">
	import { liveQuery } from 'dexie';
	import WordDrawer from '#lib/components/WordDrawer.svelte';
	import { ARTICLES, db, LEVELS, type Article, type Level, type Vocab } from '#lib/db.ts';
	import { fold } from '#lib/fold.ts';
	import { ui } from '#lib/ui.svelte.ts';

	const words = liveQuery(() => db.vocab.toArray());

	let level = $state<Level | ''>('');
	let article = $state<Article>('');
	let search = $state('');
	let category = $state('');
	const categories = $derived([...new Set(($words ?? []).map((w) => w.category).filter(Boolean))].sort());
	let editing = $state<Vocab | null>(null);

	const shown = $derived.by(() => {
		const q = fold(search);
		return ($words ?? [])
			.filter((w) => (!level || w.level === level) && (!article || w.article === article) && (!category || w.category === category))
			.filter((w) => !q || fold(`${w.article} ${w.word} ${w.meaning} ${w.category}`).includes(q))
			.sort((a, b) => a.word.localeCompare(b.word, 'de'));
	});

	function close() {
		editing = null;
		ui.newCard = false;
	}
</script>

<div class="flex items-baseline justify-between gap-4">
	<h1 class="text-4xl">Vocabulary</h1>
	<button type="button" class="btn" onclick={() => (ui.newCard = true)}>Quick add</button>
</div>

<div class="mt-6 flex flex-wrap items-end gap-x-6 gap-y-3 border-b border-ink pb-4">
	<label class="label min-w-48 flex-1">Search
		<input type="search" class="field text-base normal-case tracking-normal text-ink" bind:value={search} placeholder="Tisch, cái bàn…" />
	</label>
	<label class="label">Category
		<select class="field text-base text-ink" bind:value={category}>
			<option class="bg-paper" value="">All</option>
			{#each categories as c (c)}<option class="bg-paper">{c}</option>{/each}
		</select>
	</label>
	<label class="label">Level
		<select class="field text-base text-ink" bind:value={level}>
			<option class="bg-paper" value="">All</option>
			{#each LEVELS as l (l)}<option class="bg-paper">{l}</option>{/each}
		</select>
	</label>
	<label class="label">Genus
		<select class="field text-base text-ink" bind:value={article}>
			<option class="bg-paper" value="">All</option>
			{#each ARTICLES as g (g)}<option class="bg-paper">{g}</option>{/each}
		</select>
	</label>
</div>

<p class="label mt-3" role="status">{shown.length} of {$words?.length ?? 0} words</p>

<ul>
	{#each shown as w (w.id)}
		<li class="border-b border-hairline">
			<button type="button" class="grid w-full grid-cols-[1fr_auto] items-baseline gap-x-4 py-3 text-left hover:bg-elevated sm:grid-cols-[1fr_1fr_auto]" onclick={() => (editing = w)}>
				<span class="font-serif text-2xl {w.article ? `genus-${w.article}` : ''}" lang="de">
					{#if w.article}<span class="text-base italic">{w.article}</span>{/if}
					{w.word}
				</span>
				<span class="order-3 col-span-2 text-sm text-muted sm:order-none sm:col-span-1" lang="vi">{w.meaning}</span>
				<span class="label">{w.level}</span>
			</button>
		</li>
	{:else}
		<li class="py-10 text-center text-muted">No words match.</li>
	{/each}
</ul>

{#if editing || ui.newCard}
	{#key editing?.id}
		<WordDrawer word={editing} onclose={close} />
	{/key}
{/if}
