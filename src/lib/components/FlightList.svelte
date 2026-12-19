<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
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
	<div class="max">
		<h6>{m.route({ from: flight.from, to: flight.to })}</h6>
		<div>
			<time datetime={flight.date}>{formatDate(flight.date)}</time>
			{#if flight.departureTime}· {flight.departureTime}{/if}
		</div>
	</div>
	{#if flight.flightNumber}
		<span class="chip">{flight.flightNumber}</span>
	{/if}
{/snippet}

{#if flights.length > 0}
	<h2>{title}</h2>
	<ul>
		{#each flights as flight (flight.id)}
			<li>
				<article class="border round no-padding">
					{#if linked}
						<a class="row padding wave" href={resolve('/flight/[id]', { id: flight.id })}>
							{@render summary(flight)}
							<Icon name="chevron" />
						</a>
					{:else}
						<div class="row padding">{@render summary(flight)}</div>
					{/if}
				</article>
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
		margin-block-end: 0.5rem;
	}

	a {
		color: inherit;
		border-radius: inherit;
	}

	h6 {
		margin: 0;
		font-size: 1.25rem;
	}
</style>
