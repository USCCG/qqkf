<script lang="ts">
	import type { FeatureCollection } from 'geojson';
	import { onMount, type Component, type ComponentProps } from 'svelte';
	import { loadAirports } from '#lib/airports.ts';
	import FlatMap from '#lib/components/FlatMap.svelte';
	import type RouteMap from '#lib/components/RouteMap.lazy.svelte';
	import type { Airports } from '#lib/domain/airports.ts';
	import { routeFeatures } from '#lib/domain/routes.ts';
	import { live } from '#lib/live.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { socialDb } from '#lib/social/client.ts';
	import { logbook } from '#lib/store.ts';

	let Map = $state.raw<Component<ComponentProps<typeof RouteMap>>>();
	let airports = $state.raw<Airports>();
	let failed = $state(false);
	let flat = $state(false);

	// Authored by LLM, model GPT-6
	function useFlatMap(): void {
		flat = true;
	}

	const friends = live(() => socialDb.friends.toArray());
	const palette = ['#dc2626', '#16a34a', '#d97706', '#9333ea', '#0891b2'];
	let withFriends = $state(false);

	const colored = $derived(
		(withFriends ? ($friends ?? []) : []).map((friend, index) => ({
			...friend,
			color: palette[index % palette.length] ?? '#dc2626'
		}))
	);

	// Mine last, so that it is drawn on top.
	function layersFor(known: Airports): { id: string; color: string; data: FeatureCollection }[] {
		return [
			...colored.map((friend) => ({
				id: friend.userId,
				color: friend.color,
				data: routeFeatures(friend.flights, known)
			})),
			{ id: 'mine', color: '#2563eb', data: routeFeatures($logbook ?? [], known) }
		];
	}
	const layers = $derived($logbook && airports ? layersFor(airports) : []);

	// Edited by LLM, model GPT-6
	onMount(async () => {
		try {
			airports = await loadAirports();
		} catch {
			failed = true;
			return;
		}
		if (!navigator.onLine) {
			useFlatMap();
			return;
		}
		try {
			Map = (await import('#lib/components/RouteMap.lazy.svelte')).default;
		} catch {
			useFlatMap();
		}
	});
</script>

<h1>{m.map()}</h1>
{#if ($friends?.length ?? 0) > 0}
	<label><input type="checkbox" bind:checked={withFriends} /> {m.map_friends()}</label>
	{#each colored as friend (friend.userId)}
		<span style:color={friend.color}>● {friend.name} </span>
	{/each}
{/if}
{#if flat}
	<FlatMap {layers} />
	<p>{m.map_flat_note()}</p>
{:else if Map}
	<!-- WebGL initialization can throw before the map can report its own errors. -->
	<svelte:boundary onerror={useFlatMap}>
		{#key layers.length}
			<Map {layers} onfailed={useFlatMap} />
		{/key}
	</svelte:boundary>
{:else if failed}
	<p>{m.map_failed()}</p>
{/if}
