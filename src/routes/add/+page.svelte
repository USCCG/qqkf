<script lang="ts">
	import FlightForm from '#lib/components/FlightForm.svelte';
	import type { FlightDraft } from '#lib/domain/flight.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { flights } from '#lib/store.ts';

	let saved = $state(0);

	async function save(draft: FlightDraft): Promise<void> {
		await flights.add(draft);
		// Ask the browser not to evict the logbook under storage pressure.
		void navigator.storage.persist();
		saved++;
	}
</script>

<h1>{m.add_flight()}</h1>
{#if saved > 0}
	<p role="status">{m.flight_saved()}</p>
{/if}
{#key saved}
	<FlightForm onsave={save} />
{/key}
