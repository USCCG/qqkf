<script lang="ts">
	import { page } from '$app/state';
	import GroupInviteLink from '#lib/components/GroupInviteLink.svelte';
	import JoinRequests from '#lib/components/JoinRequests.svelte';
	import { formatTime } from '#lib/format.ts';
	import { live } from '#lib/live.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { socialDb } from '#lib/social/client.ts';

	const me = live(() => socialDb.profile.get('me'));
	const all = live(() => socialDb.groups.toArray());
	const group = $derived($all?.find((g) => g.id === page.params.id));
	const hosting = $derived(group !== undefined && group.hostId === $me?.userId);
</script>

{#if group}
	<h1>{group.name}</h1>
	<p>
		{m.group_season()}: {group.period === 'all' ? m.season_all() : group.period}
	</p>
	{#if hosting}
		<JoinRequests groupId={group.id} />
		<GroupInviteLink {group} />
	{:else if group.members.length === 0}
		<p role="status">{m.group_waiting()}</p>
	{:else if group.syncedAt}
		<p>{m.group_updated({ time: formatTime(group.syncedAt) })}</p>
	{/if}

	<ul class="list border">
		{#each group.members as member (member.userId)}
			<li>
				<span class="max">{member.name}</span>
				{#if member.userId === group.hostId}
					<span class="chip">{m.group_host()}</span>
				{/if}
			</li>
		{/each}
	</ul>
{:else if $all}
	<p>{m.group_not_found()}</p>
{/if}
