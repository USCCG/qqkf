<script lang="ts">
	import { onMount } from 'svelte';
	import ReloadPrompt from '#lib/components/ReloadPrompt.svelte';
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { connectIfNeeded } from '#lib/social/client.ts';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';
	import '../app.css';

	let { children }: LayoutProps = $props();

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

<nav>
	<a href={resolve('/')}>{m.nav_home()}</a>
	<a href={resolve('/add')}>{m.add_flight()}</a>
	<a href={resolve('/map')}>{m.map()}</a>
	<a href={resolve('/stats')}>{m.stats()}</a>
	<a href={resolve('/friends')}>{m.friends()}</a>
	<a href={resolve('/settings')}>{m.settings()}</a>
</nav>

{@render children()}
<ReloadPrompt />
