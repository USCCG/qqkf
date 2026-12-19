<script lang="ts">
	import { onMount } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import AppNav from '#lib/components/AppNav.svelte';
	import ReloadPrompt from '#lib/components/ReloadPrompt.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { connectIfNeeded } from '#lib/social/client.ts';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';
	import 'beercss/dist/cdn/beer.min.css';
	import '../app.css';

	let { children }: LayoutProps = $props();

	// BeerCSS picks its colours from a class, so follow the system setting.
	const dark = new MediaQuery('prefers-color-scheme: dark');
	$effect(() => {
		document.body.classList.toggle('dark', dark.current);
	});

	onMount(() => {
		// Failing to connect must not disturb the logbook; the friends page shows the state.
		connectIfNeeded().catch(() => undefined);
	});

	$effect(() => {
		document.documentElement.lang = getLocale();
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>{m.app_name()}</title>
</svelte:head>

<AppNav />

<main class="responsive">
	{@render children()}
</main>
<ReloadPrompt />
