<script lang="ts">
	import { resolve } from '$app/paths';
	import { live } from '#lib/live.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { session, socialDb } from '#lib/social/client.ts';

	const friends = live(() => socialDb.friends.toArray());

	const time = (timestamp: number): string =>
		new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium', timeStyle: 'short' }).format(
			timestamp
		);
</script>

<ul>
	{#each $friends ?? [] as friend (friend.userId)}
		<li>
			<a href={resolve('/friends/[userId]', { userId: friend.userId })}><b>{friend.name}</b></a>
			<span>
				{friend.syncedAt
					? m.last_synced({ time: time(friend.syncedAt), count: friend.flights.length })
					: m.never_synced()}
			</span>
			<label>
				<input
					type="checkbox"
					checked={friend.share}
					onchange={(event) => {
						const share = event.currentTarget.checked;
						void session().then((s) => s.setShare(friend.userId, share));
					}}
				/>
				{m.share_my_flights()}
			</label>
			<button
				type="button"
				onclick={() => {
					if (confirm(m.confirm_remove_friend({ name: friend.name }))) {
						void session().then((s) => s.remove(friend.userId));
					}
				}}
			>
				{m.remove_friend()}
			</button>
		</li>
	{/each}
</ul>
