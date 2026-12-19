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
			<article class="border round">
				<a href={resolve('/friends/[userId]', { userId: friend.userId })}><b>{friend.name}</b></a>
				<p>
					{friend.syncedAt
						? m.last_synced({ time: time(friend.syncedAt), count: friend.flights.length })
						: m.never_synced()}
				</p>
				<label class="checkbox">
					<input
						type="checkbox"
						checked={friend.share}
						onchange={(event) => {
							const share = event.currentTarget.checked;
							void session().then((s) => s.setShare(friend.userId, share));
						}}
					/>
					<span>{m.share_my_flights()}</span>
				</label>
				<nav>
					<button
						type="button"
						class="border"
						onclick={() => {
							if (confirm(m.confirm_remove_friend({ name: friend.name }))) {
								void session().then((s) => s.remove(friend.userId));
							}
						}}
					>
						{m.remove_friend()}
					</button>
				</nav>
			</article>
		</li>
	{/each}
</ul>

<style>
	ul {
		list-style: none;
		padding: 0;
	}

	li {
		margin-block-end: 0.5rem;
	}
</style>
