<script lang="ts">
	import { onMount } from 'svelte';
	import { loadAirports } from '#lib/airports.ts';
	import { cabinNames } from '#lib/cabins.ts';
	import type { Airports } from '#lib/domain/airports.ts';
	import { durationMinutes } from '#lib/domain/duration.ts';
	import type { Flight } from '#lib/domain/flight.ts';
	import { formatDate, formatDuration } from '#lib/format.ts';
	import { m } from '#lib/paraglide/messages.js';

	let { flight }: { flight: Flight } = $props();

	let airports = $state.raw<Airports>();
	const minutes = $derived(airports && durationMinutes(flight, airports));

	onMount(async () => {
		// Without the airport list only the duration is missing.
		airports = await loadAirports().catch(() => undefined);
	});

	const rows = $derived(
		(
			[
				[m.field_date, formatDate(flight.date)],
				[m.field_flight_number, flight.flightNumber],
				[m.field_departure_time, flight.departureTime],
				[m.field_arrival_time, flight.arrivalTime],
				[m.field_duration, minutes === undefined ? undefined : formatDuration(minutes)],
				[m.field_airline, flight.airline],
				[m.field_aircraft_type, flight.aircraftType],
				[m.field_registration, flight.registration],
				[m.field_seat, flight.seat],
				[m.field_cabin, flight.cabin && cabinNames[flight.cabin]()],
				[m.field_note, flight.note],
				[m.field_private, flight.visibility === 'private' ? m.yes() : undefined]
			] as const
		).filter(([, value]) => value !== undefined)
	);
</script>

<article class="border round">
	<dl class="grid">
		{#each rows as [label, value] (label)}
			<div class="s6">
				<dt>{label()}</dt>
				<dd>{value}</dd>
			</div>
		{/each}
	</dl>
</article>

<style>
	dt {
		font-size: 0.75rem;
		color: var(--on-surface-variant);
	}

	dd {
		margin: 0;
		font-size: 1rem;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
</style>
