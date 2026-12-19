<script lang="ts">
	import { crossings } from '#lib/domain/crossings.ts';
	import { formatDate } from '#lib/format.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type { SharedFlight } from '#lib/social/protocol.ts';
	import { logbook } from '#lib/store.ts';

	let { theirs }: { theirs: readonly SharedFlight[] } = $props();

	const found = $derived(crossings($logbook ?? [], theirs));
</script>

{#if found.length > 0}
	<h2>{m.crossed_paths()}</h2>
	<article class="border round">
		<ul>
			{#each found as crossing (crossing.kind + crossing.date + crossing.place)}
				{@const details = { date: formatDate(crossing.date), place: crossing.place }}
				<li>{crossing.kind === 'flight' ? m.same_flight(details) : m.same_airport(details)}</li>
			{/each}
		</ul>
	</article>
{/if}

<style>
	ul {
		list-style: none;
		padding: 0;
		margin: 0;
	}
</style>
