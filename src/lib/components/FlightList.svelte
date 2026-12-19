<script lang="ts">
	import type { Flight } from '#lib/domain/flight.ts';
	import { formatDate } from '#lib/format.ts';
	import { m } from '#lib/paraglide/messages.js';

	let { title, flights }: { title: string; flights: readonly Flight[] } = $props();
</script>

{#if flights.length > 0}
	<h2>{title}</h2>
	<ul>
		{#each flights as flight (flight.id)}
			<li>
				<time datetime={flight.date}>{formatDate(flight.date)}</time>
				<b>{m.route({ from: flight.from, to: flight.to })}</b>
				{flight.flightNumber}
			</li>
		{/each}
	</ul>
{/if}

<style>
	ul {
		list-style: none;
		padding: 0;
	}

	li {
		display: flex;
		gap: 1rem;
		padding-block: 0.5rem;
		border-bottom: 1px solid color-mix(in srgb, GrayText 30%, transparent);
	}
</style>
