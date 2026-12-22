<script lang="ts">
	import { resolve } from '$app/paths';
	import FlightList from '#lib/components/FlightList.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import type { Flight } from '#lib/domain/flight.ts';
	import { splitByDate } from '#lib/domain/logbook.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { logbook } from '#lib/store.ts';

	let query = $state('');
	const terms = $derived(query.trim().toUpperCase().split(/\s+/));

	// Authored by LLM, model GPT-6
	function matches(flight: Flight): boolean {
		const text = [
			flight.from,
			flight.to,
			flight.date,
			flight.flightNumber?.replace(' ', ''),
			flight.airline,
			flight.aircraftType,
			flight.registration
		]
			.join(' ')
			.toUpperCase();
		// Authored by LLM, model GPT-6
		return terms.every((term) => text.includes(term));
	}

	const results = $derived(query.trim() ? $logbook?.filter(matches) : $logbook);
	const split = $derived(results && splitByDate(results));
</script>

<h1>{m.logbook()}</h1>
{#if $logbook && split}
	{#if $logbook.length === 0}
		<article class="border round center-align large-padding">
			<p>{m.home_tagline()}</p>
			<a class="button" href={resolve('/add')}>{m.first_flight()}</a>
		</article>
	{:else}
		<TextField type="search" label={m.search_flights()} bind:value={query} autocomplete="off" />
		{#if query.trim()}
			<p role="status">{m.search_matches({ count: split.upcoming.length + split.past.length })}</p>
		{/if}
		<FlightList title={m.upcoming_flights()} flights={split.upcoming} />
		<FlightList title={m.past_flights()} flights={split.past} />
	{/if}
{/if}
