<script lang="ts">
	import { formatTime } from '#lib/format.ts';
	import InviteLink from '#lib/components/InviteLink.svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { SvelteURL } from 'svelte/reactivity';
	import { page } from '$app/state';
	import FriendPrompt from '#lib/components/FriendPrompt.svelte';
	import GroupJoin from '#lib/components/GroupJoin.svelte';
	import GroupList from '#lib/components/GroupList.svelte';
	import FriendList from '#lib/components/FriendList.svelte';
	import { live } from '#lib/live.ts';
	import TextField from '#lib/components/TextField.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { createProfile, friendRequests, session, socialDb } from '#lib/social/client.ts';
	import { readGroupInvite } from '#lib/social/group-invite.ts';
	import { encodeInvite, readInvite } from '#lib/social/invite.ts';

	const me = live(async () => (await socialDb.profile.get('me')) ?? null);
	// From the address if the link was opened here, otherwise from what was pasted.
	let incoming = $derived(readInvite(page.url.hash));
	let incomingGroup = $derived(readGroupInvite(page.url.hash));
	let pasteText = $state('');
	let pasteError = $state('');

	let name = $state('');
	let selected = $state('');
	// Authored by LLM, model GPT-6
	const invites = live(() => socialDb.invites.toCollection().reverse().sortBy('createdAt'));

	async function saveName(event: SubmitEvent): Promise<void> {
		event.preventDefault();
		if (name.trim()) await createProfile(name.trim().slice(0, 60));
	}

	// Edited by LLM, model GPT-6
	async function invite(): Promise<void> {
		selected = await (await session()).createInvite();
	}

	// Authored by LLM, model GPT-6
	function inviteLink(userId: string, name: string, secret: string): string {
		const code = encodeInvite({ userId, name, secret });
		return new SvelteURL(`${resolve('/friends')}#invite=${code}`, location.href).href;
	}

	// Authored by LLM, model GPT-6
	async function revoke(secret: string): Promise<void> {
		if (!confirm(m.invite_revoke_confirm())) return;
		await socialDb.invites.delete(secret);
		await (await session()).refresh();
	}

	// Edited by LLM, model GPT-6
	function openPasted(event: SubmitEvent, myId: string): void {
		event.preventDefault();
		const read = readInvite(pasteText);
		const group = readGroupInvite(pasteText);
		if (!read && !group) pasteError = m.paste_invalid();
		else if ((read?.userId ?? group?.hostId) === myId) pasteError = m.paste_own();
		else {
			incoming = read;
			incomingGroup = group;
			pasteText = '';
			pasteError = '';
		}
	}

	// Authored by LLM, model GPT-6
	function dismiss(): void {
		incoming = undefined;
		incomingGroup = undefined;
		// Drop the secret from the address bar and history.
		void goto(resolve('/friends'), { replace: true });
	}

	// Edited by LLM, model GPT-6
	async function addIncoming(share: boolean): Promise<void> {
		if (!incoming) return;
		await (await session()).addFromInvite(incoming, share);
		dismiss();
	}
</script>

<h1>{m.friends()}</h1>
{#if $me === null}
	{#if incoming}
		<p>{m.add_friend({ name: incoming.name })}</p>
	{:else if incomingGroup}
		<p>{m.group_join({ name: incomingGroup.group })}</p>
	{/if}
	<p>{m.profile_help()}</p>
	<form onsubmit={saveName}>
		<TextField label={m.your_name()} bind:value={name} maxlength={60} required />
		<button type="submit">{m.save()}</button>
	</form>
{:else if $me}
	{#if incoming && incoming.userId !== $me.userId}
		{#key incoming.userId + incoming.secret}
			<FriendPrompt
				title={m.add_friend({ name: incoming.name })}
				action={m.add()}
				onaccept={addIncoming}
				ondecline={dismiss}
			/>
		{/key}
	{:else if incomingGroup && incomingGroup.hostId !== $me.userId}
		<GroupJoin invite={incomingGroup} ondismiss={dismiss} />
	{:else if incoming ?? incomingGroup}
		<p>{m.paste_own()}</p>
		<button type="button" class="border" onclick={dismiss}>{m.cancel()}</button>
	{/if}

	{#each $friendRequests as request (request.userId + request.secret)}
		<FriendPrompt
			title={m.friend_request({ name: request.name })}
			action={m.accept()}
			onaccept={// Authored by LLM, model GPT-6
			async (share: boolean) => (await session()).accept(request, share)}
			ondecline={// Authored by LLM, model GPT-6
			async () => {
				(await session()).decline(request);
			}}
		/>
	{/each}

	<!-- Edited by LLM, model GPT-6 -->
	<button type="button" onclick={() => void invite()}>{m.invite()}</button>
	{#each $invites ?? [] as { secret, createdAt } (secret)}
		<article class="border round">
			<p>{m.invite_pending({ time: formatTime(createdAt) })}</p>
			{#if selected === secret}
				<p>{m.invite_explain()}</p>
				<InviteLink link={inviteLink($me.userId, $me.name, secret)} />
			{/if}
			<nav class="wrap">
				<button
					type="button"
					class="border"
					onclick={// Authored by LLM, model GPT-6
					() => {
						selected = selected === secret ? '' : secret;
					}}
				>
					{selected === secret ? m.invite_hide() : m.invite_show()}
				</button>
				<button
					type="button"
					class="border"
					onclick={// Authored by LLM, model GPT-6
					() => void revoke(secret)}
				>
					{m.invite_revoke()}
				</button>
			</nav>
		</article>
	{/each}

	<form
		onsubmit={(event) => {
			openPasted(event, $me.userId);
		}}
	>
		<TextField label={m.paste_invite()} bind:value={pasteText} autocomplete="off" />
		<button type="submit" class="border">{m.paste_open()}</button>
	</form>
	<p role="status">{pasteError}</p>

	<FriendList />
	<p>{m.online_note()}</p>

	<GroupList />
{/if}
