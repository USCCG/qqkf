<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Icon, { type IconName } from '#lib/components/Icon.svelte';
	import { m } from '#lib/paraglide/messages.js';

	const links: { href: string; label: () => string; icon: IconName }[] = [
		{ href: resolve('/'), label: m.nav_home, icon: 'home' },
		{ href: resolve('/add'), label: m.add_flight, icon: 'add' },
		{ href: resolve('/map'), label: m.map, icon: 'map' },
		{ href: resolve('/stats'), label: m.stats, icon: 'chart' },
		{ href: resolve('/friends'), label: m.friends, icon: 'group' },
		{ href: resolve('/settings'), label: m.settings, icon: 'settings' }
	];

	const here = $derived(page.url.pathname);
</script>

<!-- A rail beside the page on wide screens, a bar under it on phones; CSS hides the other. -->
{#each ['left m l', 'bottom s'] as placement (placement)}
	<nav class={placement}>
		{#each links as link (link.href)}
			{@const current = new URL(link.href, page.url.href).pathname === here}
			<a href={link.href} class={{ active: current }} aria-current={current ? 'page' : undefined}>
				<Icon name={link.icon} />
				<span>{link.label()}</span>
			</a>
		{/each}
	</nav>
{/each}
