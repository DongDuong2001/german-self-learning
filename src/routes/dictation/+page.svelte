<script lang="ts">
	import { onDestroy, onMount, tick } from 'svelte';
	import { PHRASES, type Phrase } from '#lib/data/speaking.ts';
	import { emptyProgress, loadProgress, markDictated, noteMistake, type Progress } from '#lib/progress.ts';
	import { compare, type Result } from '#lib/speech.ts';
	import { canSpeak, speak, stopSpeaking } from '#lib/tts.ts';

	let prog = $state<Progress>(emptyProgress());
	let phrase = $state<Phrase>(PHRASES[0]!);
	let typed = $state('');
	let result = $state<Result | null>(null);
	let field: HTMLInputElement | undefined;

	const done = $derived(prog.dictated.length);

	/** phrases you have not typed correctly yet come first */
	function pick(): Phrase {
		const fresh = PHRASES.filter((p) => !prog.dictated.includes(p.id));
		const pool = fresh.length ? fresh : PHRASES;
		return pool[Math.floor(Math.random() * pool.length)]!;
	}

	async function next(play: boolean) {
		phrase = pick();
		typed = '';
		result = null;
		await tick();
		field?.focus();
		if (play) speak(phrase.de);
	}

	async function submit(e: Event) {
		e.preventDefault();
		if (result) return next(true);
		if (!typed.trim()) return;
		const p = phrase;
		// every word must match: this is a spelling exercise
		result = compare(p.de, typed, 1);
		if (result.pass) {
			if (!prog.dictated.includes(p.id)) prog.dictated.push(p.id);
			await markDictated(p.id);
		} else await noteMistake({ key: `phrase:${p.id}`, kind: 'phrase', prompt: p.vi, answer: p.de, say: p.de });
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.ctrlKey || e.metaKey || e.altKey || (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, dialog'))) return;
		if (e.key.toLowerCase() === 'a') speak(phrase.de);
	}

	onMount(async () => {
		prog = await loadProgress();
		phrase = pick();
		field?.focus();
	});
	onDestroy(stopSpeaking);
</script>

<svelte:window {onkeydown} />

<h1 class="text-4xl" lang="de">Diktat</h1>
<p class="label mt-2">{done} of {PHRASES.length} phrases written correctly · listen, then type what you hear</p>

{#if !canSpeak()}
	<p class="mt-6 text-die" role="alert">This browser cannot speak text aloud, so dictation will not work here.</p>
{/if}

<form class="mt-10 max-w-2xl" onsubmit={submit}>
	<button type="button" class="btn btn-solid" disabled={!canSpeak()} onclick={() => speak(phrase.de)}>Play <span class="kbd-hint">A</span></button>
	<label class="mt-6 block">
		<span class="label">Type the sentence</span>
		<input bind:this={field} class="field mt-2 font-serif text-2xl" bind:value={typed} readonly={!!result} lang="de" autocomplete="off" autocapitalize="off" spellcheck="false" />
	</label>
	<button type="submit" class="btn mt-4">{result ? 'Next' : 'Check'} <span class="kbd-hint">↵</span></button>

	<div aria-live="polite" class="mt-8">
		{#if result}
			<p class="font-serif text-3xl leading-snug" lang="de">
				{#each result.words as w, i (i)}<span class={w.ok ? 'genus-das' : 'genus-die underline decoration-2'}>{w.text}</span>{' '}{/each}
			</p>
			<p class="mt-3 font-semibold {result.pass ? 'text-das' : 'text-die'}">
				{result.pass ? '✓ Richtig' : `✗ ${Math.round(result.score * 100)}% of the words. Red words were missing or spelled differently. It is saved in your mistakes.`}
			</p>
			<p class="mt-1 text-sm text-muted" lang="vi">{phrase.vi}</p>
		{/if}
	</div>
</form>
