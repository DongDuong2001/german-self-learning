<script lang="ts">
	import { liveQuery } from 'dexie';
	import { db } from '#lib/db.ts';
	import { exportBackup, parseImport } from '#lib/backup.ts';
	import { addWords, replaceAll } from '#lib/db.ts';
	import { localDate } from '#lib/srs.ts';
	import { streak } from '#lib/streak.ts';

	let now = $state(Date.now());
	// the date rolls over while the page stays open
	$effect(() => {
		const t = setInterval(() => (now = Date.now()), 30_000);
		return () => clearInterval(t);
	});

	const desk = $derived.by(() => {
		const at = now;
		return liveQuery(async () => ({
			due: await db.vocab.where('nextReview').belowOrEqual(localDate(at)).count(),
			total: await db.vocab.count(),
			dates: (await db.logs.orderBy('date').keys()) as string[]
		}));
	});

	const week = $derived(streak($desk?.dates ?? [], now));
	const today = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

	let message = $state('');
	let picker: HTMLInputElement;

	async function download() {
		const blob = new Blob([JSON.stringify(await exportBackup())], { type: 'application/json' });
		const a = document.createElement('a');
		a.href = URL.createObjectURL(blob);
		a.download = `werkbuch-${localDate()}.json`;
		a.click();
		setTimeout(() => URL.revokeObjectURL(a.href), 1000);
		message = 'Backup downloaded.';
	}

	let pasted = $state('');

	async function load(json: string) {
		try {
			const imported = parseImport(json);
			if (imported.kind === 'words') {
				const added = await addWords(imported.words);
				message = `Added ${added} new words; ${imported.words.length - added} were already there.`;
			} else {
				const count = imported.data.vocab.length;
				if (!confirm(`Replace everything with this backup (${count} words)? Your current words and progress will be deleted.`))
					return;
				await replaceAll(imported.data);
				message = `Restored ${count} words.`;
			}
			pasted = '';
		} catch (e) {
			message = `Import failed, nothing changed. ${e instanceof Error ? e.message : e}`;
		}
	}

	async function upload() {
		const file = picker.files?.[0];
		picker.value = '';
		if (file) await load(await file.text());
	}
</script>

<p class="label">{today.format(now)}</p>
<h1 class="sr-only">Today's Desk</h1>

<section class="mt-6 grid gap-10 md:grid-cols-[7fr_5fr]">
	<div>
		<p class="font-serif text-[clamp(7rem,28vw,15rem)] leading-[0.85] tracking-tighter tabular-nums">
			{$desk?.due ?? '·'}
		</p>
		<p class="mt-4 font-serif text-2xl italic">
			{$desk?.due === 1 ? 'card is' : 'cards are'} waiting
		</p>
	</div>

	<div class="flex flex-col justify-end gap-8 border-hairline md:border-l md:pl-10">
		<div>
			{#if $desk?.due}
				<a href="/review" class="btn btn-solid inline-block px-8 py-4 text-base">Start Review →</a>
			{:else}
				<p class="text-muted">Nothing due. {$desk?.total ?? 0} words in your notebook.</p>
				<a href="/grammar" class="btn mt-4 inline-block">Read some grammar</a>
			{/if}
		</div>

		<div class="border-t border-hairline pt-5">
			<p class="label">Last 7 days · {week.run}-day streak</p>
			<ol class="mt-3 flex justify-between">
				{#each week.days as day (day.date.getTime())}
					<li class="flex flex-col items-center gap-2">
						<span class="size-4 rounded-full border border-ink {day.done ? 'bg-ink' : 'opacity-40'}" aria-hidden="true"></span>
						<span class="label">{day.date.toLocaleDateString('en-GB', { weekday: 'narrow' })}</span>
						<span class="sr-only">{today.format(day.date)}: {day.done ? 'studied' : 'not studied'}</span>
					</li>
				{/each}
			</ol>
		</div>
	</div>
</section>

<section class="mt-16 flex flex-wrap items-center gap-3 border-t border-hairline pt-5">
	<h2 class="label mr-auto">Backup</h2>
	<button type="button" class="btn" onclick={download}>Export JSON</button>
	<button type="button" class="btn" onclick={() => picker.click()}>Upload JSON</button>
	<input bind:this={picker} type="file" accept="application/json,.json" class="hidden" onchange={upload} />
	<details class="w-full">
		<summary class="label cursor-pointer">Paste JSON</summary>
		<textarea class="mt-3 w-full rounded-md border border-hairline bg-card p-3 font-mono text-xs" rows="6" aria-label="JSON to import" placeholder={'[{ "word": "Tisch", "article": "der", "meaning": "cái bàn" }]'} bind:value={pasted}></textarea>
		<button type="button" class="btn mt-2" disabled={!pasted.trim()} onclick={() => load(pasted)}>Import pasted</button>
	</details>
	<p role="status" class="w-full text-sm text-muted">{message}</p>
</section>
