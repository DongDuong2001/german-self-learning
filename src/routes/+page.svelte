<script lang="ts">
	import { liveQuery } from 'dexie';
	import { onMount } from 'svelte';
	import { db } from '#lib/db.ts';
	import { exportBackup, parseImport } from '#lib/backup.ts';
	import { addWords, replaceAll } from '#lib/db.ts';
	import { loadGoal, saveGoal } from '#lib/goal.ts';
	import { dailyQueue, GOALS, MODE_TITLE, planModes, type Mode } from '#lib/quiz-engine.ts';
	import { canSpeak } from '#lib/tts.ts';
	import { localDate } from '#lib/srs.ts';
	import { loadProgress, markExported } from '#lib/progress.ts';
	import { reminderIcs } from '#lib/reminder.ts';
	import { streak } from '#lib/streak.ts';

	let now = $state(Date.now());
	// the date rolls over while the page stays open
	$effect(() => {
		const t = setInterval(() => (now = Date.now()), 30_000);
		return () => clearInterval(t);
	});

	let goal = $state(loadGoal());

	const tally = <T extends string>(list: T[]) => [
		...list.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<T, number>())
	];

	const desk = $derived.by(() => {
		const today = localDate(now);
		const target = goal;
		return liveQuery(async () => {
			const vocab = await db.vocab.toArray();
			const reviewed = (await db.logs.get({ date: today }))?.reviewedCount ?? 0;
			const queue = dailyQueue(vocab, { today, goal: target, reviewed });
			return {
				due: queue.length,
				total: vocab.length,
				reviewed,
				categories: tally(queue.map((c) => c.category || 'other')),
				modes: tally<Mode>(planModes(queue, vocab, { today, canSpeak: canSpeak() })),
				dates: (await db.logs.orderBy('date').keys()) as string[]
			};
		});
	});

	const week = $derived(streak($desk?.dates ?? [], now));
	const today = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

	let message = $state('');
	/** undefined until read, null when never exported */
	let lastExport = $state<string | null | undefined>(undefined);
	let remindAt = $state('19:00');

	onMount(async () => {
		lastExport = (await loadProgress()).lastExport ?? null;
		try {
			remindAt = localStorage.getItem('remindAt') ?? remindAt;
		} catch {
			// private mode: keep the default
		}
	});

	// only people who have studied are nagged, and only after a week without a backup
	const stale = $derived(
		lastExport !== undefined && !!$desk?.dates.length && (!lastExport || (Date.parse(localDate(now)) - Date.parse(lastExport)) / 864e5 > 7)
	);

	function remind() {
		try {
			const blob = new Blob([reminderIcs(remindAt)], { type: 'text/calendar' });
			const a = document.createElement('a');
			a.href = URL.createObjectURL(blob);
			a.download = 'werkbuch-daily-reminder.ics';
			a.click();
			setTimeout(() => URL.revokeObjectURL(a.href), 1000);
			try {
				localStorage.setItem('remindAt', remindAt);
			} catch {
				// the choice just lasts for this visit
			}
			message = `Reminder file downloaded. Open it to add a daily ${remindAt} event to your calendar.`;
		} catch (e) {
			message = e instanceof Error ? e.message : String(e);
		}
	}
	let picker: HTMLInputElement;

	async function download() {
		const blob = new Blob([JSON.stringify(await exportBackup())], { type: 'application/json' });
		const a = document.createElement('a');
		a.href = URL.createObjectURL(blob);
		a.download = `werkbuch-${localDate()}.json`;
		a.click();
		setTimeout(() => URL.revokeObjectURL(a.href), 1000);
		await markExported();
		lastExport = localDate();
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
			{$desk?.due === 1 ? 'card' : 'cards'} in today's mix
		</p>
		<p class="label mt-3">{$desk?.reviewed ?? 0} reviewed today · {$desk?.total ?? 0} words</p>
	</div>

	<div class="flex flex-col justify-end gap-8 border-hairline md:border-l md:pl-10">
		<fieldset class="flex items-center gap-4">
			<legend class="label">Daily goal</legend>
			{#each GOALS as g (g)}
				<label class="mt-2 flex min-h-11 items-center gap-1.5 font-mono text-sm">
					<input type="radio" name="goal" value={g} bind:group={goal} onchange={() => saveGoal(g)} />{g}
				</label>
			{/each}
		</fieldset>

		<div class="flex flex-wrap gap-3">
			{#if $desk?.due}
				<a href="/review" class="btn btn-solid inline-block px-8 py-4 text-base">Start Daily Session →</a>
			{:else}
				<p class="w-full text-muted">Today's goal is done.</p>
			{/if}
			<a href="/review?extra" class="btn inline-block py-4">Extra Random Drill</a>
		</div>

		{#if $desk?.due}
			<dl class="space-y-2 text-sm">
				<div>
					<dt class="label">Categories</dt>
					<dd class="font-mono text-xs">{$desk.categories.map(([name, n]) => `${name} ${n}`).join(' · ')}</dd>
				</div>
				<div>
					<dt class="label">Exercises</dt>
					<dd>{$desk.modes.map(([mode, n]) => `${MODE_TITLE[mode]} ${n}`).join(' · ')}</dd>
				</div>
			</dl>
		{/if}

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
	{#if stale}
		<p class="w-full border-l-2 border-die pl-3 text-sm">
			Your progress lives only on this device. {lastExport ? `Your last backup was on ${lastExport}.` : 'You have never exported a backup.'} Press Export JSON now.
		</p>
	{/if}
	<div class="flex w-full flex-wrap items-center gap-3 border-t border-hairline pt-4">
		<h2 class="label mr-auto">Daily reminder</h2>
		<input type="time" class="field w-32" aria-label="Reminder time" bind:value={remindAt} />
		<button type="button" class="btn" onclick={remind}>Add to calendar</button>
		<p class="w-full text-sm text-muted">Downloads a calendar file that repeats every day. Open it on your phone and the calendar app does the reminding.</p>
	</div>
	<p role="status" class="w-full text-sm text-muted">{message}</p>
</section>
