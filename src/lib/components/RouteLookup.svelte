<script lang="ts">
	import * as v from 'valibot';
	import { asset } from '$app/paths';
	import type { Airports } from '#lib/domain/airports.ts';
	import type { Route } from '#lib/lookup/lookup.ts';
	import { airlinesSchema, StandingData } from '#lib/lookup/standing-data.ts';
	import { m } from '#lib/paraglide/messages.js';

	interface Props {
		flightNumber: string;
		airports: Airports | undefined;
		onfound: (route: Route) => void;
	}

	let { flightNumber, airports, onfound }: Props = $props();

	let legs = $state.raw<Route[]>([]);
	let status = $state('');

	async function lookUp(known: Airports): Promise<void> {
		status = m.lookup_busy();
		legs = [];
		try {
			const response = await fetch(asset('data/airlines.json'));
			const airlines = v.parse(airlinesSchema, await response.json());
			const found = await new StandingData(airlines, known).route(flightNumber);
			status = found.length === 0 ? m.lookup_nothing() : m.lookup_check();
			// A flight with stops has several legs; the user says which one was flown.
			if (found.length === 1 && found[0]) onfound(found[0]);
			else legs = found;
		} catch {
			status = m.lookup_failed();
		}
	}
</script>

<button
	type="button"
	class="border small"
	disabled={!airports || flightNumber.trim() === ''}
	onclick={() => {
		if (airports) void lookUp(airports);
	}}
>
	{m.lookup_route()}
</button>
{#each legs as leg (leg.from + leg.to)}
	<button
		type="button"
		onclick={() => {
			onfound(leg);
		}}
	>
		{m.route({ from: leg.from, to: leg.to })}
	</button>
{/each}
<span aria-live="polite">{status}</span>
