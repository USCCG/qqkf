<script lang="ts">
	import { onMount } from 'svelte';
	import { loadAirports } from '#lib/airports.ts';
	import StatsSummary from '#lib/components/StatsSummary.svelte';
	import type { Airports } from '#lib/domain/airports.ts';
	import { today } from '#lib/domain/logbook.ts';
	import { computeStats } from '#lib/domain/stats.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { logbook } from '#lib/store.ts';

	let airports = $state.raw<Airports>();
	let failed = $state(false);

	// Flights still ahead have not been flown, so they do not count.
	const stats = $derived(
		$logbook &&
			airports &&
			computeStats(
				$logbook.filter((flight) => flight.date <= today()),
				airports
			)
	);

	onMount(async () => {
		try {
			airports = await loadAirports();
		} catch {
			failed = true;
		}
	});
</script>

<h1>{m.stats()}</h1>
{#if stats}
	<StatsSummary {stats} />
{:else if failed}
	<p>{m.stats_failed()}</p>
{/if}
