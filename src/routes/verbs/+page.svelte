<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { PRONOUNS, VERBS } from '#lib/data/verbs.ts';
	import { noteMistake } from '#lib/progress.ts';
	import { sameText } from '#lib/quiz-engine.ts';
	import { speak } from '#lib/tts.ts';

	const roll = () => ({ verb: VERBS[Math.floor(Math.random() * VERBS.length)]!, i: Math.floor(Math.random() * PRONOUNS.length) });

	let q = $state(roll());
	let typed = $state('');
	let ok = $state<boolean | null>(null);
	let right = $state(0);
	let tried = $state(0);
	let field: HTMLInputElement | undefined;

	const target = $derived(q.verb.forms[q.i]);

	async function next() {
		q = roll();
		typed = '';
		ok = null;
		await tick();
		field?.focus();
	}

	async function submit(e: Event) {
		e.preventDefault();
		if (ok !== null) return next();
		if (!typed.trim()) return;
		ok = sameText(typed, target);
		tried++;
		if (ok) right++;
		else await noteMistake({ key: `verb:${q.verb.inf}:${q.i}`, kind: 'verb', prompt: `${PRONOUNS[q.i]} ___  (${q.verb.inf}, ${q.verb.en})`, answer: `${PRONOUNS[q.i]} ${target}`, say: `${PRONOUNS[q.i]} ${target}` });
		speak(`${PRONOUNS[q.i]} ${target}`);
	}

	onMount(() => field?.focus());
</script>

<h1 class="text-4xl" lang="de">Verben</h1>
<p class="label mt-2">Present tense · {VERBS.length} verbs · type the missing form. Typing "ae", "oe", "ue" for umlauts is fine.</p>

<form class="mt-10 max-w-xl" onsubmit={submit}>
	<p class="label">{q.verb.inf} · {q.verb.en}</p>
	<div class="mt-3 flex items-baseline gap-3 font-serif text-4xl" lang="de">
		<span>{PRONOUNS[q.i]}</span>
		<input bind:this={field} class="field w-48 font-serif text-4xl" bind:value={typed} readonly={ok !== null} autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Verb form for {PRONOUNS[q.i]}" />
	</div>
	<div class="mt-6 flex items-center gap-4">
		<button type="submit" class="btn btn-solid">{ok === null ? 'Check' : 'Next'} <span class="kbd-hint">↵</span></button>
		<p class="font-mono text-sm">{right}/{tried} right</p>
	</div>
	<p class="mt-5 font-semibold {ok ? 'text-das' : 'text-die'}" role="status" aria-live="polite">
		{#if ok === true}✓ Richtig
		{:else if ok === false}✗ Not quite: <span lang="de">{PRONOUNS[q.i]} {target}</span>. It is saved in your mistakes.
		{/if}
	</p>
</form>

<h2 class="mt-16 text-2xl">All tables</h2>
<div class="mt-3 divide-y divide-hairline border-y border-hairline">
	{#each VERBS as v (v.inf)}
		<details class="py-2">
			<summary class="cursor-pointer"><span class="font-serif text-xl" lang="de">{v.inf}</span> <span class="text-muted">· {v.en}</span></summary>
			<table class="mt-2 text-sm" lang="de">
				<tbody>
					{#each PRONOUNS as p, i (p)}
						<tr><th class="pr-4 text-left font-normal text-muted">{p}</th><td class="font-mono">{v.forms[i]}</td></tr>
					{/each}
				</tbody>
			</table>
		</details>
	{/each}
</div>
