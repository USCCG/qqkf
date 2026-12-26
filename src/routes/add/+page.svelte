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
	/** Scanned or pasted legs waiting to be checked and saved; the first one fills the form. */
	let pending = $state.raw<Partial<FlightFields>[]>([]);
	// Changing the key gives a fresh form.
	let formKey = $state(0);

	// Edited by LLM, model GPT-6
	function reset(legs: Partial<FlightFields>[]): void {
		saved = undefined;
		pending = legs;
		formKey++;
	}

	// Authored by LLM, model GPT-6
	function queue(legs: Partial<FlightFields>[]): void {
		pending = legs;
	}

	// Edited by LLM, model GPT-6
	async function save(draft: FlightDraft, fromTracker: boolean): Promise<boolean> {
		saved = undefined;
		// Authored by LLM, model GPT-6
		const duplicate = (await flights.list()).some((flight) => isSameFlight(flight, draft));
		if (duplicate && (fromTracker || !confirm(m.confirm_duplicate(draft)))) return false;
		const flight = await flights.add(draft);
		void requestPersistence();
		reset(pending.slice(1));
		saved = flight;
		window.scrollTo(0, 0);
		return true;
	}
</script>

<h1>{m.add_flight()}</h1>
{#if saved}
	<p role="status">{m.flight_saved()}</p>
	<a class="link" href={resolve('/flight/[id]', { id: saved.id })}>
		{m.view_saved(saved)}
	</a>
{/if}
<ScanCamera onscan={reset} />
<ScanImage onscan={reset} />
<div class="space"></div>
{#if pending.length > 0}
	<p>
		{pending[0]?.source === 'boarding-pass'
			? m.scan_check({ count: pending.length })
			: m.history_left({ count: pending.length })}
	</p>
{/if}
{#key formKey}
	<FlightForm
		initial={pending[0] ?? {}}
		onsave={save}
		onqueue={pending.length ? undefined : queue}
	/>
{/key}

<h2>{m.csv_title()}</h2>
<CsvImport />
