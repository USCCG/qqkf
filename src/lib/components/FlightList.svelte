<script lang="ts">
	import { resolve } from '$app/paths';
	import type { SharedFlight } from '#lib/social/protocol.ts';
	import { formatDate } from '#lib/format.ts';
	import { m } from '#lib/paraglide/messages.js';

	interface Props {
		title: string;
		flights: readonly SharedFlight[];
		/** Only one's own flights have a page to open. */
		linked?: boolean;
	}

	let { title, flights, linked = true }: Props = $props();
</script>

{#snippet summary(flight: SharedFlight)}
	<time datetime={flight.date}>{formatDate(flight.date)}</time>
	<b>{m.route({ from: flight.from, to: flight.to })}</b>
	{flight.flightNumber}
{/snippet}

{#if flights.length > 0}
	<h2>{title}</h2>
	<ul>
		{#each flights as flight (flight.id)}
			<li>
				{#if linked}
					<a href={resolve('/flight/[id]', { id: flight.id })}>{@render summary(flight)}</a>
				{:else}
					<div class="row">{@render summary(flight)}</div>
				{/if}
			</li>
		{/each}
	</ul>
{/if}

<style>
	ul {
		list-style: none;
		padding: 0;
	}

	a,
	.row {
		display: flex;
		color: inherit;
		text-decoration: none;
		gap: 1rem;
		padding-block: 0.5rem;
		border-bottom: 1px solid color-mix(in srgb, GrayText 30%, transparent);
	}
</style>
