<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import GroupInviteLink from '#lib/components/GroupInviteLink.svelte';
	import Leaderboard from '#lib/components/Leaderboard.svelte';
	import JoinRequests from '#lib/components/JoinRequests.svelte';
	import { formatTime } from '#lib/format.ts';
	import { live } from '#lib/live.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { groups, socialDb } from '#lib/social/client.ts';

	const me = live(() => socialDb.profile.get('me'));
	const all = live(() => socialDb.groups.toArray());
	const group = $derived($all?.find((g) => g.id === page.params.id));
	const hosting = $derived(group !== undefined && group.hostId === $me?.userId);

	async function leave(id: string, name: string): Promise<void> {
		if (!confirm(hosting ? m.confirm_group_delete({ name }) : m.confirm_group_leave({ name }))) {
			return;
		}
		await goto(resolve('/friends'));
		await (await groups()).leave(id);
	}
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
				{:else if hosting}
					<button
						type="button"
						class="border"
						aria-label={m.remove_member({ name: member.name })}
						onclick={() => void groups().then((s) => s.removeMember(group.id, member.userId))}
					>
						{m.remove_friend()}
					</button>
				{/if}
			</li>
		{/each}
	</ul>

	{#if group.members.length > 0}
		<h2>{m.leaderboard()}</h2>
		<p>{m.leaderboard_note()}</p>
		{#if $me}
			<Leaderboard {group} myId={$me.userId} />
		{/if}
	{/if}

	<button type="button" class="border" onclick={() => void leave(group.id, group.name)}>
		{hosting ? m.group_delete() : m.group_leave()}
	</button>
{:else if $all}
	<p>{m.group_not_found()}</p>
{/if}
