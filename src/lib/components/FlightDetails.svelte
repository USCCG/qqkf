<script lang="ts">
	import { cabinNames } from '#lib/cabins.ts';
	import type { Flight } from '#lib/domain/flight.ts';
	import { formatDate } from '#lib/format.ts';
	import { m } from '#lib/paraglide/messages.js';

	let { flight }: { flight: Flight } = $props();

	const rows = $derived(
		(
			[
				[m.field_date, formatDate(flight.date)],
				[m.field_flight_number, flight.flightNumber],
				[m.field_departure_time, flight.departureTime],
				[m.field_arrival_time, flight.arrivalTime],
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

<dl>
	{#each rows as [label, value] (label)}
		<dt>{label()}</dt>
		<dd>{value}</dd>
	{/each}
</dl>

<style>
	dt {
		font-weight: bold;
	}

	dd {
		margin: 0 0 0.5rem;
		white-space: pre-wrap;
	}
</style>
