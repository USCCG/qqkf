<script lang="ts">
	import { onMount } from 'svelte';
	import AirportField from '#lib/components/AirportField.svelte';
	import { fillHistory, flightAwareLinks } from '#lib/import/history.ts';
	import TextField from '#lib/components/TextField.svelte';
	import { cabinNames } from '#lib/cabins.ts';
	import { loadAirports } from '#lib/airports.ts';
	import type { Airports } from '#lib/domain/airports.ts';
	import { cabins, type FlightDraft } from '#lib/domain/flight.ts';
	import { emptyFields, type FieldName, type FlightFields, toDraft } from '#lib/domain/form.ts';
	import { m } from '#lib/paraglide/messages.js';

	interface Props {
		onqueue?: ((legs: Partial<FlightFields>[]) => void) | undefined;
		initial?: Partial<FlightFields>;
		onsave: (draft: FlightDraft) => Promise<void>;
	}

	let { initial = {}, onsave, onqueue }: Props = $props();

	// The form owns its values once shown; later changes to `initial` must not overwrite typing.
	// svelte-ignore state_referenced_locally
	const fields = $state(emptyFields(initial));
	let invalid = $state<ReadonlySet<string>>(new Set());
	let airports = $state.raw<Airports>();
	let airportsFailed = $state(false);
	let saving = $state(false);
	let importing = $state(false);
	let status = $state('');

	// Authored by LLM, model GPT-6
	async function paste(event: ClipboardEvent): Promise<void> {
		if (event.target instanceof HTMLTextAreaElement) return;
		const text = event.clipboardData?.getData('text/plain').trim();
		if (!text || !/^https?:\/\/(?:[a-z0-9-]+\.)*flightaware\.com\//i.test(text)) return;
		event.preventDefault();
		if (saving || importing) return;
		importing = true;
		status = '';
		try {
			const [first, second] = await flightAwareLinks(text);
			if (!first || (second && !onqueue)) {
				status = m.history_single();
			} else if (!fillHistory(fields, first.fields, first.alternate)) {
				status = m.history_conflict();
			} else {
				invalid = new Set();
				if (second) onqueue?.([first.fields, second.fields]);
				status = m.history_check();
			}
		} catch {
			status = m.history_invalid();
		} finally {
			importing = false;
		}
	}
	let saveFailed = $state(false);

	type TextName = Exclude<FieldName, 'from' | 'to' | 'cabin' | 'note' | 'visibility' | 'source'>;
	const inputs: { name: TextName; label: () => string; type?: 'date' | 'time' }[] = [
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

	// Edited by LLM, model GPT-6
	async function submit(event: SubmitEvent): Promise<void> {
		event.preventDefault();
		if (saving || importing) return;
		saveFailed = false;
		const result = toDraft(fields);
		invalid = 'invalid' in result ? result.invalid : new Set();
		if (!('draft' in result)) return;
		saving = true;
		try {
			await onsave(result.draft);
		} catch {
			saveFailed = true;
		} finally {
			saving = false;
		}
	}
</script>

<svelte:window onpaste={paste} />

<form onsubmit={submit} novalidate>
	<div class="grid">
		<div class="s12 m6">
			<AirportField
				label={m.field_from()}
				bind:value={fields.from}
				{airports}
				invalid={invalid.has('from')}
			/>
		</div>
		<div class="s12 m6">
			<AirportField
				label={m.field_to()}
				bind:value={fields.to}
				{airports}
				invalid={invalid.has('to')}
			/>
		</div>
	</div>
	{#if airportsFailed}
		<p role="status">{m.airports_unavailable()}</p>
	{/if}

	<div class="grid">
		{#each inputs as input (input.name)}
			<div class="s12 m6">
				<TextField
					label={input.label()}
					type={input.type ?? 'text'}
					bind:value={fields[input.name]}
					invalid={invalid.has(input.name)}
				/>
				{#if input.name === 'flightNumber'}
					<small>{m.history_paste()}</small>
					{#if status}
						<p role="status">{status}</p>
					{/if}
				{/if}
			</div>
		{/each}
	</div>

	<div class="field label suffix border">
		<select id="cabin" bind:value={fields.cabin}>
			<option value="">{m.cabin_unspecified()}</option>
			{#each cabins as cabin (cabin)}
				<option value={cabin}>{cabinNames[cabin]()}</option>
			{/each}
		</select>
		<label for="cabin">{m.field_cabin()}</label>
	</div>
	<div class={['field textarea label border', { invalid: invalid.has('note') }]}>
		<textarea id="note" bind:value={fields.note} aria-invalid={invalid.has('note')}></textarea>
		<label for="note">{m.field_note()}</label>
	</div>
	<label class="checkbox">
		<input
			type="checkbox"
			checked={fields.visibility === 'private'}
			onchange={(event) => {
				fields.visibility = event.currentTarget.checked ? 'private' : 'friends';
			}}
		/>
		<span>{m.field_private()}</span>
	</label>

	{#if invalid.size > 0}
		<p role="alert" class="error-text">{m.form_invalid()}</p>
	{:else if saveFailed}
		<p role="alert" class="error-text">{m.save_failed()}</p>
	{/if}
	<nav>
		<button type="submit" disabled={saving || importing}>{m.save()}</button>
	</nav>
</form>
