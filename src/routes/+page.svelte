<script lang="ts">
	import FlightList from '#lib/components/FlightList.svelte';
	import { splitByDate } from '#lib/domain/logbook.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { logbook } from '#lib/store.ts';

	const split = $derived($logbook && splitByDate($logbook));
</script>

<h1>{m.app_name()}</h1>
{#if split}
	{#if split.upcoming.length + split.past.length === 0}
		<p>{m.home_tagline()}</p>
	{:else}
		<FlightList title={m.upcoming_flights()} flights={split.upcoming} />
		<FlightList title={m.past_flights()} flights={split.past} />
	{/if}
{/if}
