<script lang="ts">
	import { onMount } from 'svelte';
	import { addWord, db, ARTICLES, LEVELS, type Vocab, type WordInput } from '#lib/db.ts';

	let { word, onclose }: { word: Vocab | null; onclose: () => void } = $props();

	const blank: WordInput = { word: '', meaning: '', level: 'A1', article: '', plural: '', exampleDe: '', exampleVi: '', category: '' };
	// the parent re-keys this component per word, so reading the prop once is enough
	// svelte-ignore state_referenced_locally
	const source = word ?? blank;
	let form = $state<WordInput>({
		word: source.word,
		meaning: source.meaning,
		level: source.level,
		article: source.article,
		category: source.category,
		plural: source.plural,
		exampleDe: source.exampleDe,
		exampleVi: source.exampleVi
	});
	let error = $state('');
	let dialog: HTMLDialogElement;

	onMount(() => dialog.showModal());

	async function save(e: SubmitEvent) {
		e.preventDefault();
		const data = $state.snapshot(form);
		for (const k of ['word', 'meaning', 'plural', 'exampleDe', 'exampleVi', 'category'] as const) data[k] = data[k].trim();
		if (!data.word || !data.meaning) {
			error = 'German and Vietnamese are both required.';
			return;
		}
		try {
			// update() touches only these fields, so the review schedule is kept
			if (word) await db.vocab.update(word.id, data);
			else await addWord(data);
			dialog.close();
		} catch (err) {
			error = `Could not save: ${err instanceof Error ? err.message : err}`;
		}
	}

	async function remove() {
		if (!word || !confirm(`Delete "${word.word}" and its review schedule? This cannot be undone.`)) return;
		await db.vocab.delete(word.id);
		dialog.close();
	}
</script>

<dialog bind:this={dialog} {onclose} aria-labelledby="drawer-title">
	<form onsubmit={save} class="flex min-h-full flex-col gap-4 p-6">
		<div class="flex items-baseline justify-between border-b border-hairline pb-3">
			<h2 id="drawer-title" class="text-2xl">{word ? 'Edit word' : 'New word'}</h2>
			<button type="button" class="label" onclick={() => dialog.close()}>Close · Esc</button>
		</div>
		<label class="label">German (without article)
			<!-- svelte-ignore a11y_autofocus -->
			<input class="field font-serif text-2xl normal-case text-ink" lang="de" bind:value={form.word} required autofocus />
		</label>
		<fieldset>
			<legend class="label">Article</legend>
			<div class="mt-2 flex gap-4 text-sm">
				{#each ARTICLES as g (g)}
					<label class="flex items-center gap-1.5"><input type="radio" bind:group={form.article} value={g} />{g}</label>
				{/each}
				<label class="flex items-center gap-1.5"><input type="radio" bind:group={form.article} value="" />none</label>
			</div>
		</fieldset>
		<label class="label">Plural
			<input class="field text-base normal-case tracking-normal text-ink" lang="de" bind:value={form.plural} />
		</label>
		<label class="label">Vietnamese
			<input class="field text-base normal-case tracking-normal text-ink" lang="vi" bind:value={form.meaning} required />
		</label>
		<label class="label">Category
			<input class="field text-base normal-case tracking-normal text-ink" bind:value={form.category} placeholder="do-an, gia-dinh…" />
		</label>
		<label class="label">Level
			<select class="field text-base text-ink" bind:value={form.level}>
				{#each LEVELS as l (l)}<option class="bg-paper">{l}</option>{/each}
			</select>
		</label>
		<label class="label">Example (German)
			<textarea class="field text-base normal-case tracking-normal text-ink" lang="de" rows="2" bind:value={form.exampleDe}></textarea>
		</label>
		<label class="label">Example (Vietnamese)
			<textarea class="field text-base normal-case tracking-normal text-ink" lang="vi" rows="2" bind:value={form.exampleVi}></textarea>
		</label>
		<p role="alert" class="text-sm text-die">{error}</p>
		<div class="mt-auto flex justify-between gap-3">
			{#if word}<button type="button" class="btn text-die" onclick={remove}>Delete</button>{/if}
			<button type="submit" class="btn btn-solid ml-auto">Save</button>
		</div>
	</form>
</dialog>

<style>
	dialog {
		margin: 0 0 0 auto;
		height: 100dvh;
		max-height: 100dvh;
		width: min(28rem, 100vw);
		max-width: 100vw;
		border: 0;
		border-left: 1px solid var(--border-hairline);
		background: var(--bg-paper);
		color: var(--ink-primary);
		animation: slide 0.25s ease-out;
	}
	dialog::backdrop {
		background: rgb(0 0 0 / 0.35);
	}
	@keyframes slide {
		from {
			transform: translateX(100%);
		}
	}
</style>
