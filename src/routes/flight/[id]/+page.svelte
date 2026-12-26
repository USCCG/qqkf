<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import FlightDetails from '#lib/components/FlightDetails.svelte';
	import FlightForm from '#lib/components/FlightForm.svelte';
	import type { FlightDraft } from '#lib/domain/flight.ts';
	import { fromFlight } from '#lib/domain/form.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { flights, logbook } from '#lib/store.ts';

	const id = $derived(page.params.id ?? '');
	const flight = $derived($logbook?.find((candidate) => candidate.id === id));
	let editing = $state(false);

	// Edited by LLM, model GPT-6
	async function save(draft: FlightDraft): Promise<boolean> {
		await flights.update(id, draft);
		editing = false;
		return true;
	}

	async function remove(): Promise<void> {
		if (!confirm(m.confirm_delete())) return;
		await flights.remove(id);
		await goto(resolve('/'));
	}
</script>

{#if flight}
	<h1>{m.route({ from: flight.from, to: flight.to })}</h1>
	{#if editing}
		<FlightForm initial={fromFlight(flight)} onsave={save} />
		<button
			type="button"
			onclick={() => {
				editing = false;
			}}
		>
			{m.cancel()}
		</button>
	{:else}
		<FlightDetails {flight} />
		<nav>
			<button
				type="button"
				onclick={() => {
					editing = true;
				}}
			>
				{m.edit()}
			</button>
			<button type="button" class="border" onclick={() => void remove()}>
				{m.delete_flight()}
			</button>
		</nav>
	{/if}
{:else if $logbook}
	<p>{m.flight_not_found()}</p>
{/if}
