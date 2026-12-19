<script lang="ts">
	import { onMount } from 'svelte';
	import AirportField from '#lib/components/AirportField.svelte';
	import RouteLookup from '#lib/components/RouteLookup.svelte';
	import { cabinNames } from '#lib/cabins.ts';
	import { loadAirports } from '#lib/airports.ts';
	import type { Airports } from '#lib/domain/airports.ts';
	import { cabins, type FlightDraft } from '#lib/domain/flight.ts';
	import { emptyFields, type FieldName, type FlightFields, toDraft } from '#lib/domain/form.ts';
	import { m } from '#lib/paraglide/messages.js';

	interface Props {
		initial?: Partial<FlightFields>;
		onsave: (draft: FlightDraft) => Promise<void>;
	}

	let { initial = {}, onsave }: Props = $props();

	// The form owns its values once shown; later changes to `initial` must not overwrite typing.
	// svelte-ignore state_referenced_locally
	const fields = $state(emptyFields(initial));
	let invalid = $state<ReadonlySet<string>>(new Set());
	let airports = $state.raw<Airports>();
	let airportsFailed = $state(false);
	let saving = $state(false);

	type TextField = Exclude<FieldName, 'from' | 'to' | 'cabin' | 'note' | 'visibility' | 'source'>;
	const inputs: { name: TextField; label: () => string; type?: 'date' | 'time' }[] = [
		{ name: 'date', label: m.field_date, type: 'date' },
		{ name: 'flightNumber', label: m.field_flight_number },
		{ name: 'departureTime', label: m.field_departure_time, type: 'time' },
		{ name: 'arrivalTime', label: m.field_arrival_time, type: 'time' },
		{ name: 'airline', label: m.field_airline },
		{ name: 'aircraftType', label: m.field_aircraft_type },
		{ name: 'registration', label: m.field_registration },
		{ name: 'seat', label: m.field_seat }
	];

	onMount(async () => {
		try {
			airports = await loadAirports();
		} catch {
			// Codes can still be typed by hand.
			airportsFailed = true;
		}
	});

	async function submit(event: SubmitEvent): Promise<void> {
		event.preventDefault();
		const result = toDraft(fields);
		invalid = 'invalid' in result ? result.invalid : new Set();
		if (!('draft' in result)) return;
		saving = true;
		try {
			await onsave(result.draft);
		} finally {
			saving = false;
		}
	}
</script>

<form onsubmit={submit} novalidate>
	<AirportField
		label={m.field_from()}
		bind:value={fields.from}
		{airports}
		invalid={invalid.has('from')}
	/>
	<AirportField
		label={m.field_to()}
		bind:value={fields.to}
		{airports}
		invalid={invalid.has('to')}
	/>
	{#if airportsFailed}
		<p role="status">{m.airports_unavailable()}</p>
	{/if}

	{#each inputs as input (input.name)}
		<label>
			{input.label()}
			<input
				type={input.type ?? 'text'}
				bind:value={fields[input.name]}
				aria-invalid={invalid.has(input.name)}
			/>
		</label>
		{#if input.name === 'flightNumber'}
			<RouteLookup
				flightNumber={fields.flightNumber}
				{airports}
				onfound={(route) => {
					Object.assign(fields, route);
				}}
			/>
		{/if}
	{/each}

	<label>
		{m.field_cabin()}
		<select bind:value={fields.cabin}>
			<option value="">{m.cabin_unspecified()}</option>
			{#each cabins as cabin (cabin)}
				<option value={cabin}>{cabinNames[cabin]()}</option>
			{/each}
		</select>
	</label>
	<label>
		{m.field_note()}
		<textarea bind:value={fields.note} aria-invalid={invalid.has('note')}></textarea>
	</label>
	<label>
		<input
			type="checkbox"
			checked={fields.visibility === 'private'}
			onchange={(event) => {
				fields.visibility = event.currentTarget.checked ? 'private' : 'friends';
			}}
		/>
		{m.field_private()}
	</label>

	{#if invalid.size > 0}
		<p role="alert">{m.form_invalid()}</p>
	{/if}
	<button type="submit" disabled={saving}>{m.save()}</button>
</form>
