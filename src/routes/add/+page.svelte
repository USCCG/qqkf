<script lang="ts">
	import CsvImport from '#lib/components/CsvImport.svelte';
	import FlightForm from '#lib/components/FlightForm.svelte';
	import ScanCamera from '#lib/components/ScanCamera.svelte';
	import ScanImage from '#lib/components/ScanImage.svelte';
	import type { FlightDraft } from '#lib/domain/flight.ts';
	import type { FlightFields } from '#lib/domain/form.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { flights } from '#lib/store.ts';

	let saved = $state(0);
	/** Scanned legs still waiting to be checked and saved; the first one fills the form. */
	let pending = $state.raw<Partial<FlightFields>[]>([]);
	// Changing the key gives a fresh form.
	let formKey = $state(0);

	function scanned(legs: Partial<FlightFields>[]): void {
		pending = legs;
		formKey++;
	}

	async function save(draft: FlightDraft): Promise<void> {
		await flights.add(draft);
		// Ask the browser not to evict the logbook under storage pressure.
		void navigator.storage.persist();
		saved++;
		scanned(pending.slice(1));
	}
</script>

<h1>{m.add_flight()}</h1>
{#if saved > 0}
	<p role="status">{m.flight_saved()}</p>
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
