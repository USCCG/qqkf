<script lang="ts">
	import * as v from 'valibot';
	import { asset } from '$app/paths';
	import { onDestroy } from 'svelte';
	import type { Airports } from '#lib/domain/airports.ts';
	import type { Route } from '#lib/lookup/lookup.ts';
	import { airlinesSchema, StandingData } from '#lib/lookup/standing-data.ts';
	import { m } from '#lib/paraglide/messages.js';

	interface Props {
		flightNumber: string;
		airports: Airports | undefined;
		canPrefill: boolean;
		onfound: (route: Route) => void;
	}

	let { flightNumber, airports, canPrefill, onfound }: Props = $props();

	let legs = $state.raw<Route[]>([]);
	let status = $state('');
	let busy = $state(false);
	let current = true;

	// The form replaces this component whenever the flight number changes.
	// Authored by LLM, model GPT-6
	onDestroy(() => {
		current = false;
	});

	// Edited by LLM, model GPT-6
	async function lookUp(known: Airports): Promise<void> {
		const number = flightNumber;
		busy = true;
		status = m.lookup_busy();
		legs = [];
		try {
			const response = await fetch(asset('data/airlines.json'));
			const airlines = v.parse(airlinesSchema, await response.json());
			const found = await new StandingData(airlines, known).route(number);
			if (!current) return;
			status = found.length === 0 ? m.lookup_nothing() : m.lookup_check();
			// Ask before replacing airports or an airline already filled in by hand or a scan.
			if (canPrefill && found.length === 1 && found[0]) onfound(found[0]);
			else legs = found;
		} catch {
			status = m.lookup_failed();
		} finally {
			busy = false;
		}
	}
</script>

<button
	type="button"
	class="border small"
	disabled={!airports || busy || flightNumber.trim() === ''}
	onclick={() => {
		if (airports) void lookUp(airports);
	}}
>
	{m.lookup_route()}
</button>
{#each legs as leg (leg)}
	<button
		type="button"
		onclick={// Edited by LLM, model GPT-6
		() => {
			onfound(leg);
			legs = [];
		}}
	>
		{m.lookup_use({ from: leg.from, to: leg.to })}
	</button>
{/each}
<span aria-live="polite">{status}</span>
