<script lang="ts">
	import { resolve } from '$app/paths';
	import CsvImport from '#lib/components/CsvImport.svelte';
	import FlightForm from '#lib/components/FlightForm.svelte';
	import ScanCamera from '#lib/components/ScanCamera.svelte';
	import ScanImage from '#lib/components/ScanImage.svelte';
	import { isSameFlight } from '#lib/domain/duplicates.ts';
	import type { Flight, FlightDraft } from '#lib/domain/flight.ts';
	import type { FlightFields } from '#lib/domain/form.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { flights, requestPersistence } from '#lib/store.ts';

	let saved = $state.raw<Flight>();
	/** Scanned legs still waiting to be checked and saved; the first one fills the form. */
	let pending = $state.raw<Partial<FlightFields>[]>([]);
	// Changing the key gives a fresh form.
	let formKey = $state(0);

	// Edited by LLM, model GPT-6
	function scanned(legs: Partial<FlightFields>[]): void {
		saved = undefined;
		pending = legs;
		formKey++;
	}

	// Edited by LLM, model GPT-6
	async function save(draft: FlightDraft): Promise<void> {
		saved = undefined;
		// Authored by LLM, model GPT-6
		const duplicate = (await flights.list()).some((flight) => isSameFlight(flight, draft));
		if (duplicate && !confirm(m.confirm_duplicate(draft))) return;
		const flight = await flights.add(draft);
		void requestPersistence();
		scanned(pending.slice(1));
		saved = flight;
		window.scrollTo(0, 0);
	}
</script>

<h1>{m.add_flight()}</h1>
{#if saved}
	<p role="status">{m.flight_saved()}</p>
	<a class="link" href={resolve('/flight/[id]', { id: saved.id })}>
		{m.view_saved(saved)}
	</a>
{/if}
<ScanCamera onscan={scanned} />
<ScanImage onscan={scanned} />
<div class="space"></div>
{#if pending.length > 0}
	<p>{m.scan_check({ count: pending.length })}</p>
{/if}
{#key formKey}
	<FlightForm initial={pending[0] ?? {}} onsave={save} />
{/key}

<h2>{m.csv_title()}</h2>
<CsvImport />
