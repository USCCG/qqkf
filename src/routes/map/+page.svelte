<script lang="ts">
	import { onMount, type Component, type ComponentProps } from 'svelte';
	import { loadAirports } from '#lib/airports.ts';
	import type RouteMap from '#lib/components/RouteMap.lazy.svelte';
	import type { Airports } from '#lib/domain/airports.ts';
	import { routeFeatures } from '#lib/domain/routes.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { logbook } from '#lib/store.ts';

	let Map = $state.raw<Component<ComponentProps<typeof RouteMap>>>();
	let airports = $state.raw<Airports>();
	let failed = $state(false);

	const layers = $derived(
		$logbook && airports
			? [{ id: 'mine', color: '#2563eb', data: routeFeatures($logbook, airports) }]
			: []
	);

	onMount(async () => {
		try {
			const [component, list] = await Promise.all([
				import('#lib/components/RouteMap.lazy.svelte'),
				loadAirports()
			]);
			Map = component.default;
			airports = list;
		} catch {
			failed = true;
		}
	});
</script>

<h1>{m.map()}</h1>
{#if Map}
	<Map {layers} />
	<p>{m.map_online_note()}</p>
{:else if failed}
	<p>{m.map_failed()}</p>
{/if}
