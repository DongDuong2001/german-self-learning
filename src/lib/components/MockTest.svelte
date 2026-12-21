<script lang="ts">
	import { onDestroy } from 'svelte';
	import { matches, type MockTest, type Part } from '#lib/data/mocktests.ts';
	import { noteMistake, recordScore } from '#lib/progress.ts';
	import { canSpeak, speak, stopSpeaking } from '#lib/tts.ts';

	let { test, only }: { test: MockTest; only?: string[] } = $props();

	const SKILLS = [
		['listening', 'Hören'],
		['reading', 'Lesen'],
		['writing', 'Schreiben'],
		['speaking', 'Sprechen']
	] as const;

	let skill = $state<(typeof SKILLS)[number][0]>('listening');
	// `only` limits the tabs, e.g. to Lesen for the single reading exercises
	const shown = $derived(only ? SKILLS.filter(([id]) => only.includes(id)) : SKILLS);
	const active = $derived(shown.some(([id]) => id === skill) ? skill : shown[0][0]);
	/** sections whose answers are revealed */
	let checked = $state<Record<string, boolean>>({});
	let picked = $state<Record<string, number>>({});
	let typed = $state<string[]>([]);
	let letter = $state('');

	const words = $derived(letter.trim() ? letter.trim().split(/\s+/).length : 0);
	const formScore = $derived(test.form.fields.filter((f, i) => matches(typed[i] ?? '', f.accept)).length);

	const items = (parts: Part[]) => parts.flatMap((p) => p.items);
	const score = (section: 'listening' | 'reading') =>
		items(test[section]).filter((item, i) => picked[`${section}-${i}`] === item.answer).length;
	/** position of an item counted across the parts of its section */
	const number = (parts: Part[], p: number, i: number) => items(parts.slice(0, p)).length + i;

	/** reveals the answers, saves the score and keeps every wrong question in the mistake notebook */
	function finish(section: string) {
		checked[section] = true;
		if (section === 'writing') return void recordScore(`${test.id}:writing`, formScore, test.form.fields.length).catch(() => {});
		const s = section as 'listening' | 'reading';
		const all = items(test[s]);
		recordScore(`${test.id}:${s}`, score(s), all.length).catch(() => {});
		all.forEach((item, i) => {
			if (picked[`${s}-${i}`] === item.answer) return;
			noteMistake({ key: `test:${test.id}:${s}:${i}`, kind: 'test', prompt: item.q, answer: item.options[item.answer]!, note: item.why, say: item.audio }).catch(() => {});
		});
	}

	function reset(section: string) {
		checked[section] = false;
		for (const key of Object.keys(picked)) if (key.startsWith(`${section}-`)) delete picked[key];
		if (section === 'writing') {
			typed = [];
			letter = '';
		}
	}

	onDestroy(stopSpeaking);
</script>

<div class="mt-6 flex flex-wrap gap-x-6 border-b border-hairline" role="group" aria-label="Skill">
	{#each shown as [id, name] (id)}
		<button type="button" lang="de" class="border-b-2 border-transparent py-2 font-serif text-2xl aria-pressed:border-ink" aria-pressed={active === id} onclick={() => { stopSpeaking(); skill = id; }}>
			{name}
		</button>
	{/each}
</div>

{#if active === 'listening' || active === 'reading'}
	{@render choices(active)}
{:else if active === 'writing'}
	<section class="mt-8">
		<h3 class="text-2xl">Teil 1 · Formular</h3>
		<p class="mt-3 max-w-prose leading-relaxed" lang="de">{test.form.text}</p>
		<div class="mt-4 max-w-md space-y-4">
			{#each test.form.fields as field, i (field.label)}
				<label class="block text-sm" lang="de">
					{field.label}
					<input class="field" bind:value={typed[i]} readonly={checked.writing} autocomplete="off" />
					{#if checked.writing}
						<span class={matches(typed[i] ?? '', field.accept) ? 'text-das' : 'text-die'}>
							{matches(typed[i] ?? '', field.accept) ? '✓ Richtig' : `✗ Lösung: ${field.accept[0]}`}
						</span>
					{/if}
				</label>
			{/each}
		</div>
	</section>

	<section class="mt-10 border-t border-hairline pt-6">
		<h3 class="text-2xl">Teil 2 · Nachricht</h3>
		<p class="mt-3 max-w-prose" lang="de">{test.message.task}</p>
		<ul class="mt-2 list-disc pl-5 text-sm" lang="vi">
			{#each test.message.points as point (point)}<li>{point}</li>{/each}
		</ul>
		<textarea class="mt-4 w-full max-w-prose rounded-md border border-hairline bg-card p-3" rows="7" lang="de" aria-label="Your message" bind:value={letter}></textarea>
		<p class="label">{words} words</p>
		{#if checked.writing}
			<div class="mt-4 max-w-prose border-l-2 border-hairline pl-4">
				<p class="label">Sample answer · compare: every point covered, greeting, closing, verb in position 2</p>
				<p class="mt-2 font-serif text-lg whitespace-pre-line" lang="de">{test.message.model}</p>
			</div>
		{/if}
	</section>

	{@render controls('writing', `Form: ${formScore}/${test.form.fields.length}. Compare your message with the sample.`)}
{:else}
	{#each test.speaking as part (part.title)}
		<section class="mt-8 border-t border-hairline pt-6 first-of-type:border-0">
			<h3 class="text-2xl" lang="de">{part.title}</h3>
			<p class="mt-1 text-sm text-muted" lang="vi">{part.instruction}</p>
			<ul class="mt-4 space-y-3">
				{#each part.prompts as prompt (prompt.card)}
					<li class="rounded-md border border-hairline bg-card p-4">
						<p class="font-semibold" lang="de">{prompt.card}</p>
						<details class="mt-2">
							<summary class="label cursor-pointer">Sample answer</summary>
							<p class="mt-2 font-serif text-lg" lang="de">{prompt.model}</p>
							<button type="button" class="btn mt-2" disabled={!canSpeak()} onclick={() => speak(prompt.model)}>Play</button>
						</details>
					</li>
				{/each}
			</ul>
		</section>
	{/each}
	<p class="mt-6 text-sm text-muted">Say your answer aloud first, then open the sample.</p>
{/if}

{#snippet choices(section: 'listening' | 'reading')}
	{#if section === 'listening' && !canSpeak()}
		<p class="mt-4 text-die" role="alert">This browser cannot speak text aloud, so the listening test will not work here.</p>
	{/if}
	{#each test[section] as part, p (part.title)}
		<section class="mt-8">
			<h3 class="text-2xl" lang="de">{part.title}</h3>
			<p class="mt-1 text-sm text-muted" lang="vi">{part.instruction}</p>
			{#if part.text}
				<p class="mt-4 max-w-prose rounded-md border border-hairline bg-card p-5 whitespace-pre-line" lang="de">{part.text}</p>
			{/if}
			{#each part.items as item, i (item.q + i)}
				{const n = $derived(number(test[section], p, i))}
				{const key = $derived(`${section}-${n}`)}
				<fieldset class="mt-6">
					<legend class="font-medium" lang="de">{n + 1}. {item.q}</legend>
					{#if item.audio}
						<button type="button" class="btn mt-2" disabled={!canSpeak()} onclick={() => speak(item.audio!)}>
							▶ Play<span class="sr-only"> question {n + 1}</span>
						</button>
					{/if}
					<div class="mt-2 space-y-1">
						{#each item.options as option, o (option)}
							<label class="flex items-baseline gap-2 {checked[section] && o === item.answer ? 'font-bold text-das' : ''}">
								<input type="radio" name="{test.id}-{key}" value={o} checked={picked[key] === o} disabled={checked[section]} onchange={() => (picked[key] = o)} />
								<span lang="de">{option}</span>
							</label>
						{/each}
					</div>
					{#if checked[section]}
						<p class="mt-2 text-sm {picked[key] === item.answer ? 'text-das' : 'text-die'}" lang="vi">
							{picked[key] === item.answer ? '✓ Đúng.' : '✗ Sai.'} {item.why}
						</p>
						{#if item.audio}<p class="mt-1 text-sm text-muted italic" lang="de">{item.audio}</p>{/if}
					{/if}
				</fieldset>
			{/each}
		</section>
	{/each}
	{@render controls(section, `${score(section)}/${items(test[section]).length} correct (${Math.round((score(section) / items(test[section]).length) * 100)}%, pass mark 60%).`)}
{/snippet}

{#snippet controls(section: string, result: string)}
	<div class="mt-10 flex flex-wrap items-center gap-4 border-y border-hairline py-4">
		{#if checked[section]}
			<button type="button" class="btn" onclick={() => reset(section)}>Try again</button>
		{:else}
			<button type="button" class="btn btn-solid" onclick={() => finish(section)}>Check answers</button>
		{/if}
		<p role="status" class="font-semibold">{checked[section] ? result : ''}</p>
	</div>
{/snippet}
