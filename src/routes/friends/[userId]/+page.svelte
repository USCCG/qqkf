<script lang="ts">
	import { page } from '$app/state';
	import Crossings from '#lib/components/Crossings.svelte';
	import FlightList from '#lib/components/FlightList.svelte';
	import { splitByDate } from '#lib/domain/logbook.ts';
	import { live } from '#lib/live.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { socialDb } from '#lib/social/client.ts';

	const friends = live(() => socialDb.friends.toArray());
	const friend = $derived($friends?.find((f) => f.userId === page.params.userId));
	const split = $derived(
		friend && splitByDate(friend.flights.toSorted((a, b) => b.date.localeCompare(a.date)))
	);
</script>

{#if friend && split}
	<h1>{friend.name}</h1>
	{#if friend.flights.length === 0}
		<p>{m.friend_no_flights()}</p>
	{/if}
	<Crossings theirs={friend.flights} />
	<FlightList title={m.upcoming_flights()} flights={split.upcoming} linked={false} />
	<FlightList title={m.past_flights()} flights={split.past} linked={false} />
{:else if $friends}
	<p>{m.friend_not_found()}</p>
{/if}
