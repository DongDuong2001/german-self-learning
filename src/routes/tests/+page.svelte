<script lang="ts">
	import MockTest from '#lib/components/MockTest.svelte';
	import { TESTS, type MockTest as Test } from '#lib/data/mocktests.ts';
	import { READING } from '#lib/data/reading.ts';

	let current = $state(TESTS[0].id);
	// "lesen-N" is the Nth single reading exercise, shown as a test that only has a reading part
	const exercise = $derived(current.startsWith('lesen-') ? Number(current.slice(6)) : 0);
	const test = $derived<Test>(
		exercise
			? { id: current, title: '', listening: [], reading: [READING[exercise - 1]], form: { text: '', fields: [] }, message: { task: '', points: [], model: '' }, speaking: [] }
			: (TESTS.find((t) => t.id === current) ?? TESTS[0])
	);
</script>

<h1 class="text-4xl">Mock tests</h1>
<p class="label mt-2">A1 · Start Deutsch 1 format · answers are not saved if you leave this page</p>

<div class="mt-6 flex flex-wrap gap-3" role="group" aria-label="Choose a test">
	{#each TESTS as t (t.id)}
		<button type="button" lang="de" class="btn aria-pressed:bg-ink aria-pressed:text-paper" aria-pressed={current === t.id} onclick={() => (current = t.id)}>
			{t.title}
		</button>
	{/each}
</div>

<h2 class="mt-10 text-2xl" lang="de">Lesen · {READING.length} Übungen</h2>
<p class="label mt-1">One short text each, 4 questions · answers shown when you check</p>
<div class="mt-3 flex flex-wrap gap-2" role="group" aria-label="Choose a reading exercise">
	{#each READING as _, i (i)}
		<button type="button" class="btn min-w-11 font-mono aria-pressed:bg-ink aria-pressed:text-paper" aria-pressed={current === `lesen-${i + 1}`} onclick={() => (current = `lesen-${i + 1}`)}>{i + 1}</button>
	{/each}
</div>

<!-- answers stay while switching skills; choosing another test starts it clean -->
{#key current}
	<MockTest {test} only={exercise ? ['reading'] : undefined} />
{/key}
