<script lang="ts">
	import { liveQuery } from 'dexie';
	import { db } from '#lib/db.ts';
	import { exportBackup, parseBackup, restoreBackup } from '#lib/backup.ts';
	import { streak } from '#lib/streak.ts';

	let now = $state(Date.now());
	// cards on a 10-minute step become due while the page is open
	$effect(() => {
		const t = setInterval(() => (now = Date.now()), 30_000);
		return () => clearInterval(t);
	});

	const desk = $derived.by(() => {
		const at = now;
		return liveQuery(async () => ({
			due: await db.vocab.where('due').belowOrEqual(at).count(),
			total: await db.vocab.count(),
			times: (await db.logs.orderBy('at').keys()) as number[]
		}));
	});

	const week = $derived(streak($desk?.times ?? [], now));
	const today = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

	let message = $state('');
	let picker: HTMLInputElement;

	async function download() {
		const blob = new Blob([JSON.stringify(await exportBackup())], { type: 'application/json' });
		const a = document.createElement('a');
		a.href = URL.createObjectURL(blob);
		a.download = `werkbuch-${new Date().toLocaleDateString('sv')}.json`;
		a.click();
		setTimeout(() => URL.revokeObjectURL(a.href), 1000);
		message = 'Backup downloaded.';
	}

	async function upload() {
		const file = picker.files?.[0];
		picker.value = '';
		if (!file) return;
		try {
			const backup = parseBackup(await file.text());
			if (!confirm(`Replace everything with this backup (${backup.vocab.length} words)? Your current words and progress will be deleted.`))
				return;
			await restoreBackup(backup);
			message = `Restored ${backup.vocab.length} words.`;
		} catch (e) {
			message = `Import failed, nothing changed. ${e instanceof Error ? e.message : e}`;
		}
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
	<button type="button" class="btn" onclick={() => picker.click()}>Import JSON</button>
	<input bind:this={picker} type="file" accept="application/json,.json" class="hidden" onchange={upload} />
	<p role="status" class="w-full text-sm text-muted">{message}</p>
</section>
