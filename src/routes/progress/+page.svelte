<script lang="ts">
	import { liveQuery } from 'dexie';
	import { CATEGORY_EN } from '#lib/data/english.ts';
	import { TESTS } from '#lib/data/mocktests.ts';
	import { PHRASES } from '#lib/data/speaking.ts';
	import { db } from '#lib/db.ts';
	import { isNew } from '#lib/quiz-engine.ts';
	import { loadProgress, type Progress } from '#lib/progress.ts';
	import { localDate } from '#lib/srs.ts';
	import { streak } from '#lib/streak.ts';

	const today = localDate();
	const STRONG = 21; // days: a card scheduled this far out counts as well known
	const SKILL: Record<string, string> = { listening: 'Hören', reading: 'Lesen', writing: 'Schreiben' };

	const data = liveQuery(async () => {
		const vocab = await db.vocab.toArray();
		const dates = (await db.logs.orderBy('date').keys()) as string[];
		const progress: Progress = await loadProgress();
		const rows = new Map<string, { words: number; started: number; strong: number; due: number }>();
		for (const c of vocab) {
			const r = rows.get(c.category || 'other') ?? { words: 0, started: 0, strong: 0, due: 0 };
			r.words++;
			if (!isNew(c)) {
				r.started++;
				if (c.nextReview <= today) r.due++;
				if (c.interval >= STRONG) r.strong++;
			}
			rows.set(c.category || 'other', r);
		}
		return { total: vocab.length, rows: [...rows], dates, progress };
	});

	const sum = (k: 'started' | 'strong' | 'due') => ($data?.rows ?? []).reduce((n, [, r]) => n + r[k], 0);
	const week = $derived(streak($data?.dates ?? []));

	/** "a1-1:reading" -> "Modelltest 1 · Lesen"; "lesen-7" -> "Lesen 7" */
	function name(id: string) {
		const [test, skill] = id.split(':');
		if (test?.startsWith('lesen-')) return `Lesen ${test.slice(6)}`;
		return `${TESTS.find((t) => t.id === test)?.title ?? test}${skill ? ` · ${SKILL[skill] ?? skill}` : ''}`;
	}

	const scores = $derived.by(() => {
		const by = new Map<string, { best: number; last: number; tries: number; date: string }>();
		for (const t of $data?.progress.tests ?? []) {
			const pct = Math.round((t.score / t.total) * 100);
			const o = by.get(t.id);
			by.set(t.id, { best: Math.max(o?.best ?? 0, pct), last: pct, tries: (o?.tries ?? 0) + 1, date: t.date });
		}
		return [...by];
	});
	const speakDue = $derived(PHRASES.filter((p) => ($data?.progress.speak[p.id]?.due ?? '9') <= today).length);
	const spoken = $derived(PHRASES.filter((p) => ($data?.progress.speak[p.id]?.n ?? 0) > 0).length);
	const weakest = $derived(
		[...($data?.rows ?? [])]
			.filter(([, r]) => r.words >= 5 && r.started >= 3)
			.sort((a, b) => a[1].strong / a[1].started - b[1].strong / b[1].started)[0]
	);
</script>

<h1 class="text-4xl">Progress</h1>
<p class="label mt-2">What you have studied, how well it sticks, and what to do next</p>

{#if $data}
	<dl class="mt-8 grid grid-cols-2 gap-x-8 gap-y-6 sm:grid-cols-4">
		<div><dt class="label">Words started</dt><dd class="font-serif text-5xl">{sum('started')}<span class="text-xl text-muted"> / {$data.total}</span></dd></div>
		<div><dt class="label">Well known (≥{STRONG} days)</dt><dd class="font-serif text-5xl">{sum('strong')}</dd></div>
		<div><dt class="label">Due now</dt><dd class="font-serif text-5xl">{sum('due')}</dd></div>
		<div><dt class="label">Day streak</dt><dd class="font-serif text-5xl">{week.run}</dd></div>
	</dl>

	{#if weakest}
		<p class="mt-8 max-w-prose border-l-2 border-ink pl-4">
			Your weakest topic is <strong>{CATEGORY_EN[weakest[0]] ?? weakest[0]}</strong>: only {weakest[1].strong} of {weakest[1].started} started words are well known. <a class="underline" href="/review?extra">Run an extra drill</a>.
		</p>
	{/if}

	<h2 class="mt-12 text-2xl">Words by topic</h2>
	<table class="mt-3 w-full max-w-2xl text-left text-sm">
		<thead class="label"><tr><th class="py-1 font-normal">Topic</th><th class="font-normal">Words</th><th class="font-normal">Started</th><th class="font-normal">Known</th><th class="font-normal">Due</th></tr></thead>
		<tbody class="divide-y divide-hairline border-y border-hairline font-mono">
			{#each $data.rows as [id, r] (id)}
				<tr><th class="py-2 text-left font-sans font-normal">{CATEGORY_EN[id] ?? 'Other'}</th><td>{r.words}</td><td>{r.started}</td><td>{r.strong}</td><td>{r.due}</td></tr>
			{/each}
		</tbody>
	</table>

	<h2 class="mt-12 text-2xl">Speaking and writing</h2>
	<ul class="mt-3 max-w-2xl divide-y divide-hairline border-y border-hairline">
		<li class="flex justify-between py-2"><a class="underline" href="/speak">Speaking phrases said well</a><span class="font-mono">{spoken} / {PHRASES.length}</span></li>
		<li class="flex justify-between py-2"><span>Speaking phrases due today</span><span class="font-mono">{speakDue}</span></li>
		<li class="flex justify-between py-2"><a class="underline" href="/dictation">Dictation sentences written correctly</a><span class="font-mono">{$data.progress.dictated.length} / {PHRASES.length}</span></li>
		<li class="flex justify-between py-2"><a class="underline" href="/mistakes">Mistakes in the notebook</a><span class="font-mono">{$data.progress.mistakes.length}</span></li>
	</ul>

	<h2 class="mt-12 text-2xl">Test scores</h2>
	{#if scores.length}
		<table class="mt-3 w-full max-w-2xl text-left text-sm">
			<thead class="label"><tr><th class="py-1 font-normal">Test</th><th class="font-normal">Last</th><th class="font-normal">Best</th><th class="font-normal">Tries</th></tr></thead>
			<tbody class="divide-y divide-hairline border-y border-hairline font-mono">
				{#each scores as [id, s] (id)}
					<tr><th class="py-2 text-left font-sans font-normal" lang="de">{name(id)}</th><td class={s.last >= 60 ? 'text-das' : 'text-die'}>{s.last}%</td><td>{s.best}%</td><td>{s.tries}</td></tr>
				{/each}
			</tbody>
		</table>
		<p class="label mt-2">Pass mark is 60%. A score is saved each time you press Check answers.</p>
	{:else}
		<p class="mt-3 text-muted">No scores yet. Finish a section on the <a class="underline" href="/tests">Tests</a> page and press Check answers.</p>
	{/if}
{/if}
