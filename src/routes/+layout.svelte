<script lang="ts">
	import ReloadPrompt from '#lib/components/ReloadPrompt.svelte';
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';
	import '../app.css';

	let { children }: LayoutProps = $props();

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
	<a href={resolve('/settings')}>{m.settings()}</a>
</nav>

{@render children()}
<ReloadPrompt />
