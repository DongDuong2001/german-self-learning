<script lang="ts">
	import { liveQuery } from 'dexie';
	import { db } from '#lib/db.ts';
	import { TOPICS } from '#lib/data/grammar.ts';
	import { renderMarkdown } from '#lib/markdown.ts';

	const progress = liveQuery(() => db.grammar.toArray());
	const completed = $derived(new Set(($progress ?? []).filter((g) => g.completed).map((g) => g.slug)));
	const note = $derived(($progress ?? []).find((g) => g.slug === current));

	let current = $state(TOPICS[0].id);
	const topic = $derived(TOPICS.find((t) => t.id === current) ?? TOPICS[0]);
	/** chosen option per drill, keyed by topic and index */
	let picked = $state<Record<string, number>>({});

	const toggle = (done: boolean) =>
		note && db.grammar.update(note.id, { completed: done ? 1 : 0 });
</script>

<h1 class="text-4xl">Grammar</h1>
<p class="label mt-2">A1 notes · {TOPICS.filter((t) => completed.has(t.id)).length}/{TOPICS.length} completed</p>

<div class="mt-8 grid gap-10 md:grid-cols-[14rem_1fr]">
	<nav aria-label="Grammar topics">
		<ol class="border-t border-ink">
			{#each TOPICS as t, i (t.id)}
				<li class="border-b border-hairline">
					<button type="button" class="flex w-full gap-3 py-2.5 text-left text-sm aria-[current=true]:font-bold" aria-current={t.id === current} onclick={() => (current = t.id)}>
						<span class="font-mono text-muted">{String(i + 1).padStart(2, '0')}</span>
						<span class="flex-1">{t.title}</span>
						{#if completed.has(t.id)}<span role="img" aria-label="completed">●</span>{/if}
					</button>
				</li>
			{/each}
		</ol>
	</nav>

	<article class="max-w-prose">
		<h2 class="text-3xl" lang="de">{topic.title}</h2>
		<p class="mt-2 text-lg" lang="vi">{topic.summary}</p>

		<!-- renderMarkdown escapes all HTML -->
		<div class="notes" lang="vi">{@html renderMarkdown(note?.content ?? '')}</div>

		<section class="mt-10 border-t border-ink pt-5">
			<h3 class="text-xl">Mini-drill</h3>
			{#each topic.drills as drill, i (`${topic.id}-${i}`)}
				{const key = $derived(`${topic.id}-${i}`)}
				<fieldset class="mt-5">
					<legend class="font-medium">{i + 1}. {drill.question}</legend>
					<div class="mt-2 flex flex-wrap gap-2">
						{#each drill.options as option, o (option)}
							<button type="button" class="btn font-normal aria-pressed:border-2" aria-pressed={picked[key] === o} onclick={() => (picked[key] = o)}>
								{option}
							</button>
						{/each}
					</div>
					<p role="status" class="mt-2 text-sm {picked[key] === drill.answer ? 'text-das' : 'text-die'}" lang="vi">
						{#if picked[key] === drill.answer}✓ Đúng. {drill.why}{:else if picked[key] !== undefined}✗ Chưa đúng, thử lại.{/if}
					</p>
				</fieldset>
			{/each}
		</section>

		<label class="mt-10 flex items-center gap-3 border-y border-hairline py-4 font-semibold">
			<input type="checkbox" class="size-5" checked={completed.has(topic.id)} onchange={(e) => toggle(e.currentTarget.checked)} />
			Mark this topic completed
		</label>
	</article>
</div>

<style>
	.notes :global(h3) {
		margin-top: 2rem;
		border-top: 1px solid var(--border-hairline);
		padding-top: 1.25rem;
		font-size: 1.25rem;
	}
	.notes :global(p) {
		margin-top: 0.5rem;
		line-height: 1.625;
	}
	.notes :global(ul) {
		margin-top: 1rem;
		border-left: 2px solid var(--border-hairline);
		padding-left: 1rem;
	}
	.notes :global(li) {
		margin-top: 0.5rem;
	}
	.notes :global(strong) {
		font-family: var(--font-serif);
		font-size: 1.2rem;
		font-weight: 400;
	}
</style>
