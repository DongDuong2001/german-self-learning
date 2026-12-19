<script lang="ts">
	import '@fontsource/instrument-serif';
	import '@fontsource/instrument-serif/400-italic.css';
	import '@fontsource-variable/plus-jakarta-sans';
	import '@fontsource-variable/jetbrains-mono';
	import '../app.css';
	import { onMount, type Snippet } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { seedIfEmpty } from '#lib/db.ts';
	import { ui } from '#lib/ui.svelte.ts';

	let { children }: { children: Snippet } = $props();

	const NAV = [
		{ href: '/review', label: 'Review', key: 'r' },
		{ href: '/vocab', label: 'Vocab', key: 'v' },
		{ href: '/grammar', label: 'Grammar', key: 'g' },
		{ href: '/tests', label: 'Tests', key: 't' }
	] as const;

	let ready = $state(false);
	let failed = $state('');

	onMount(() => {
		navigator.storage?.persist?.().catch(() => {});
		seedIfEmpty().then(
			() => (ready = true),
			(e) => (failed = String(e))
		);
	});

	function newCard() {
		ui.newCard = true;
		goto('/vocab');
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
		const t = e.target as HTMLElement;
		if (t.closest('input, textarea, select, dialog')) return;
		const key = e.key.toLowerCase();
		const link = NAV.find((n) => n.key === key);
		if (link) goto(link.href);
		else if (key === 'n') {
			e.preventDefault(); // otherwise the "n" lands in the drawer's first field
			newCard();
		}
	}

	function toggleTheme() {
		const root = document.documentElement;
		root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
		try {
			localStorage.setItem('theme', root.dataset.theme);
		} catch {
			// private mode: the choice just lasts for this visit
		}
	}
</script>

<svelte:window {onkeydown} />

<div class="mx-auto flex min-h-dvh max-w-5xl flex-col px-5 sm:px-8">
	<header class="flex flex-wrap items-baseline gap-x-6 gap-y-2 border-b border-hairline py-4">
		<a href="/" class="mr-auto font-serif text-xl" aria-current={page.url.pathname === '/' ? 'page' : undefined}>
			Werkbuch
		</a>
		<nav aria-label="Main" class="flex flex-wrap items-baseline gap-x-5 gap-y-2 text-sm">
			{#each NAV as item (item.href)}
				<a
					href={item.href}
					aria-current={page.url.pathname === item.href ? 'page' : undefined}
					class="flex items-baseline gap-1.5 border-b border-transparent pb-0.5 aria-[current=page]:border-ink"
				>
					{item.label} <kbd class="kbd-hint max-sm:hidden">{item.key.toUpperCase()}</kbd>
				</a>
			{/each}
			<button type="button" onclick={newCard} class="flex items-baseline gap-1.5">
				New <kbd class="kbd-hint max-sm:hidden">N</kbd>
			</button>
		</nav>
		<button type="button" onclick={toggleTheme} class="label" aria-label="Toggle light or dark theme">
			◐ Theme
		</button>
	</header>

	<main class="flex-1 py-10">
		{#if failed}
			<p role="alert" class="text-die">
				Could not open local storage, so nothing can be saved. Private browsing may block it. ({failed})
			</p>
		{:else if ready}
			{@render children()}
		{:else}
			<p class="label" role="status">Opening notebook…</p>
		{/if}
	</main>
</div>
