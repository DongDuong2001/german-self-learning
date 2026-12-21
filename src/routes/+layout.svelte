<script lang="ts">
	import '@fontsource/instrument-serif';
	import '@fontsource/instrument-serif/400-italic.css';
	import '@fontsource-variable/plus-jakarta-sans';
	import '@fontsource-variable/jetbrains-mono';
	import '../app.css';
	import { onMount, type Snippet } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { initDb } from '#lib/db.ts';
	import { ui } from '#lib/ui.svelte.ts';

	let { children }: { children: Snippet } = $props();

	const NAV = [
		{ href: '/review', label: 'Review', key: 'r' },
		{ href: '/vocab', label: 'Vocab', key: 'v' },
		{ href: '/grammar', label: 'Grammar', key: 'g' },
		{ href: '/tests', label: 'Tests', key: 't' },
		{ href: '/speak', label: 'Speak', key: 's' },
		{ href: '/practice', label: 'Practice', key: 'p' }
	] as const;

	// phone tab bar: the desk plus the same four pages, as 24px line icons
	const TABS = [
		{ href: '/', label: 'Desk', icon: 'M3 11l9-8 9 8M5 9.5V21h5v-6h4v6h5V9.5' },
		{ href: '/review', label: 'Review', icon: 'M7 3h12v14H7zM7 7H5v14h12v-4' },
		{ href: '/vocab', label: 'Vocab', icon: 'M12 6c-2-2-5-2-9-1v14c4-1 7-1 9 1 2-2 5-2 9-1V5c-4-1-7-1-9 1zm0 0v14' },
		{ href: '/grammar', label: 'Grammar', icon: 'M4 6h16M4 10h10M4 14h16M4 18h10' },
		{ href: '/tests', label: 'Tests', icon: 'M9 4H5v17h14V4h-4M9 3h6v4H9zM8.5 14l2.5 2.5 4.5-5' },
		{ href: '/practice', label: 'Practice', icon: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z' }
	] as const;

	let ready = $state(false);
	let failed = $state('');

	onMount(() => {
		navigator.storage?.persist?.().catch(() => {});
		initDb().then(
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

<div class="mx-auto flex min-h-dvh max-w-5xl flex-col px-5 max-sm:pb-(--tabbar) sm:px-8">
	<header class="flex flex-wrap items-baseline gap-x-6 gap-y-2 border-b border-hairline py-4">
		<a href="/" class="mr-auto font-serif text-xl" aria-current={page.url.pathname === '/' ? 'page' : undefined}>
			Werkbuch
		</a>
		<nav aria-label="Main" class="flex flex-wrap items-baseline gap-x-5 gap-y-2 text-sm max-sm:hidden">
			{#each NAV as item (item.href)}
				<a
					href={item.href}
					aria-current={page.url.pathname === item.href ? 'page' : undefined}
					class="flex items-baseline gap-1.5 border-b border-transparent pb-0.5 aria-[current=page]:border-ink"
				>
					{item.label} <kbd class="kbd-hint">{item.key.toUpperCase()}</kbd>
				</a>
			{/each}
			<button type="button" onclick={newCard} class="flex items-baseline gap-1.5">
				New <kbd class="kbd-hint">N</kbd>
			</button>
		</nav>
		<button type="button" onclick={newCard} class="label min-h-11 sm:hidden">+ New</button>
		<button type="button" onclick={toggleTheme} class="label max-sm:min-h-11" aria-label="Toggle light or dark theme">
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

<nav aria-label="Tabs" class="fixed inset-x-0 bottom-0 z-10 grid grid-cols-6 border-t border-hairline bg-paper/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md sm:hidden">
	{#each TABS as tab (tab.href)}
		{const active = $derived(page.url.pathname === tab.href)}
		<a href={tab.href} aria-current={active ? 'page' : undefined} class="flex h-14 flex-col items-center justify-center gap-1 text-[0.6875rem] {active ? 'font-bold text-ink' : 'text-muted'}">
			<svg class="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width={active ? 2.25 : 1.5} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={tab.icon} /></svg>
			{tab.label}
		</a>
	{/each}
</nav>
