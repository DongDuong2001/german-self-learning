<script lang="ts">
	import MockTest from '#lib/components/MockTest.svelte';
	import { TESTS } from '#lib/data/mocktests.ts';

	let current = $state(TESTS[0].id);
	const test = $derived(TESTS.find((t) => t.id === current) ?? TESTS[0]);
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

<!-- answers stay while switching skills; choosing another test starts it clean -->
{#key current}
	<MockTest {test} />
{/key}
