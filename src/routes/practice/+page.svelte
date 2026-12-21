<script lang="ts">
	import { onMount } from 'svelte';
	import { loadProgress } from '#lib/progress.ts';

	let mistakes = $state(0);
	onMount(async () => (mistakes = (await loadProgress()).mistakes.length));

	const ROWS = $derived([
		{ href: '/speak', name: 'Sprechen', note: 'Say 225 phrases into the microphone; the app checks every word.' },
		{ href: '/dictation', name: 'Diktat', note: 'Listen and type the sentence. Trains listening and spelling.' },
		{ href: '/verbs', name: 'Verben', note: 'Present-tense endings of 28 verbs, including the irregular and separable ones.' },
		{ href: '/mistakes', name: 'Mistake notebook', note: `${mistakes} saved. Everything you got wrong, to practise until it sticks.` },
		{ href: '/words', name: 'Words in English', note: 'Every A1 word explained in English, with examples and tips.' },
		{ href: '/progress', name: 'Progress', note: 'Words learned, weak topics, test scores.' }
	]);
</script>

<h1 class="text-4xl">Practice</h1>
<p class="label mt-2">More ways to train, beyond the daily review</p>

<ul class="mt-8 max-w-2xl divide-y divide-hairline border-y border-hairline">
	{#each ROWS as r (r.href)}
		<li>
			<a href={r.href} class="flex items-baseline justify-between gap-6 py-4">
				<span>
					<span class="font-serif text-3xl">{r.name}</span>
					<span class="mt-1 block text-sm text-muted">{r.note}</span>
				</span>
				<span aria-hidden="true">→</span>
			</a>
		</li>
	{/each}
</ul>
