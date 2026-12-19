<script lang="ts">
	import { liveQuery } from 'dexie';
	import { db } from '#lib/db.ts';
	import { renderMarkdown } from '#lib/markdown.ts';

	const topics = liveQuery(() => db.grammar.orderBy('id').toArray());

	let current = $state('');
	const topic = $derived(($topics ?? []).find((t) => t.slug === current) ?? $topics?.[0]);
	/** chosen option per drill, keyed by topic and index */
	let picked = $state<Record<string, string>>({});

	const toggle = (done: boolean) => topic && db.grammar.update(topic.id, { completed: done ? 1 : 0 });
</script>

<h1 class="text-4xl">Grammar</h1>
<p class="label mt-2">A1 notes · {$topics?.filter((t) => t.completed).length ?? 0}/{$topics?.length ?? 0} completed</p>

<div class="mt-8 grid gap-10 md:grid-cols-[15rem_1fr]">
	<nav aria-label="Grammar topics">
		<ol class="border-t border-ink">
			{#each $topics ?? [] as t, i (t.slug)}
				<li class="border-b border-hairline">
					<button type="button" class="flex w-full gap-3 py-2.5 text-left text-sm aria-[current=true]:font-bold" aria-current={t.slug === topic?.slug} onclick={() => (current = t.slug)}>
						<span class="font-mono text-muted">{String(i + 1).padStart(2, '0')}</span>
						<span class="flex-1" lang="vi">{t.title}</span>
						{#if t.completed}<span role="img" aria-label="completed">●</span>{/if}
					</button>
				</li>
			{/each}
		</ol>
	</nav>

	{#if topic}
		<article class="min-w-0 max-w-prose">
			<h2 class="text-3xl" lang="vi">{topic.title}</h2>
			<p class="mt-2 text-lg" lang="vi">{topic.summary}</p>

			<!-- renderMarkdown escapes all HTML -->
			<div class="notes" lang="vi">{@html renderMarkdown(topic.content)}</div>

			<section class="mt-10 border-t border-hairline pt-5">
				<h3 class="text-xl">Examples</h3>
				<dl class="mt-4 space-y-3 border-l-2 border-hairline pl-4">
					{#each topic.examples as example (example.de)}
						<div>
							<dt class="font-serif text-xl" lang="de">{example.de}</dt>
							<dd class="text-sm text-muted" lang="vi">{example.vi}</dd>
							<dd class="font-mono text-xs text-muted">{example.note}</dd>
						</div>
					{/each}
				</dl>
			</section>

			<section class="mt-10 border-t border-ink pt-5">
				<h3 class="text-xl">Mini-drill</h3>
				{#each topic.drills as drill, i (`${topic.slug}-${i}`)}
					{const key = $derived(`${topic.slug}-${i}`)}
					<fieldset class="mt-5">
						<legend class="font-medium" lang="vi">{i + 1}. {drill.prompt}</legend>
						<div class="mt-2 flex flex-wrap gap-2">
							{#each drill.options as option (option)}
								<button type="button" class="btn text-left font-normal aria-pressed:border-2" aria-pressed={picked[key] === option} onclick={() => (picked[key] = option)}>
									{option}
								</button>
							{/each}
						</div>
						<p role="status" class="mt-2 text-sm {picked[key] === drill.answer ? 'text-das' : 'text-die'}" lang="vi">
							{#if picked[key] === drill.answer}✓ Đúng. {drill.explanation}{:else if picked[key] !== undefined}✗ Chưa đúng, thử lại.{/if}
						</p>
					</fieldset>
				{/each}
			</section>

			<label class="mt-10 flex items-center gap-3 border-y border-hairline py-4 font-semibold">
				<input type="checkbox" class="size-5" checked={!!topic.completed} onchange={(e) => toggle(e.currentTarget.checked)} />
				Mark this topic completed
			</label>
		</article>
	{/if}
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
	.notes :global(code) {
		font-family: var(--font-mono);
		font-size: 0.875em;
		background: var(--bg-elevated);
		border-radius: 0.25rem;
		padding: 0 0.25rem;
	}
	.notes :global(table) {
		display: block;
		overflow-x: auto;
		margin-top: 1rem;
		border-collapse: collapse;
	}
	.notes :global(th),
	.notes :global(td) {
		border-bottom: 1px solid var(--border-hairline);
		padding: 0.4rem 1rem 0.4rem 0;
		text-align: left;
	}
</style>
