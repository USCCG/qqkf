<script lang="ts">
	import { renderSVG } from 'uqr';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { SvelteURL } from 'svelte/reactivity';
	import { page } from '$app/state';
	import GroupJoin from '#lib/components/GroupJoin.svelte';
	import GroupList from '#lib/components/GroupList.svelte';
	import FriendList from '#lib/components/FriendList.svelte';
	import { live } from '#lib/live.ts';
	import TextField from '#lib/components/TextField.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { createProfile, friendRequests, session, socialDb } from '#lib/social/client.ts';
	import { type GroupInvite, readGroupInvite } from '#lib/social/group-invite.ts';
	import { encodeInvite, type InviteCode, readInvite } from '#lib/social/invite.ts';

	const me = live(async () => (await socialDb.profile.get('me')) ?? null);
	// From the address if the link was opened here, otherwise from what was pasted.
	let pasted = $state.raw<InviteCode>();
	const incoming = $derived(pasted ?? readInvite(page.url.hash));
	let pastedGroup = $state.raw<GroupInvite>();
	const incomingGroup = $derived(pastedGroup ?? readGroupInvite(page.url.hash));
	let pasteText = $state('');
	let pasteError = $state('');

	let name = $state('');
	let share = $state(true);
	let link = $state('');

	async function saveName(event: SubmitEvent): Promise<void> {
		event.preventDefault();
		if (name.trim()) await createProfile(name.trim().slice(0, 60));
	}

	async function invite(userId: string, myName: string): Promise<void> {
		const secret = await (await session()).createInvite();
		const path = `${resolve('/friends')}#invite=${encodeInvite({ userId, name: myName, secret })}`;
		link = new SvelteURL(path, location.href).href;
	}

	function openPasted(event: SubmitEvent, myId: string): void {
		event.preventDefault();
		const read = readInvite(pasteText);
		const group = readGroupInvite(pasteText);
		if (!read && !group) pasteError = m.paste_invalid();
		else if ((read?.userId ?? group?.hostId) === myId) pasteError = m.paste_own();
		else {
			pasted = read;
			pastedGroup = group;
			pasteText = '';
			pasteError = '';
		}
	}

	async function addIncoming(): Promise<void> {
		if (!incoming) return;
		await (await session()).addFromInvite(incoming, share);
		pasted = undefined;
		// Drop the secret from the address bar and history.
		await goto(resolve('/friends'), { replace: true });
	}
</script>

<h1>{m.friends()}</h1>
{#if $me === null}
	<form onsubmit={saveName}>
		<TextField label={m.your_name()} bind:value={name} maxlength={60} required />
		<button type="submit">{m.save()}</button>
	</form>
{:else if $me}
	{#if incoming && incoming.userId !== $me.userId}
		<article class="round secondary-container">
			<h2>{m.add_friend({ name: incoming.name })}</h2>
			<label class="checkbox">
				<input type="checkbox" bind:checked={share} />
				<span>{m.share_my_flights()}</span>
			</label>
			<nav>
				<button type="button" onclick={() => void addIncoming()}>{m.add()}</button>
			</nav>
		</article>
	{/if}

	{#if incomingGroup && incomingGroup.hostId !== $me.userId}
		<GroupJoin invite={incomingGroup} />
	{/if}

	{#each $friendRequests as request (request.userId)}
		<article class="round secondary-container">
			<h2>{m.friend_request({ name: request.name })}</h2>
			<label class="checkbox">
				<input type="checkbox" bind:checked={share} />
				<span>{m.share_my_flights()}</span>
			</label>
			<nav>
				<button type="button" onclick={() => void session().then((s) => s.accept(request, share))}>
					{m.accept()}
				</button>
				<button
					type="button"
					class="border"
					onclick={() => {
						void session().then((s) => {
							s.decline(request);
						});
					}}
				>
					{m.decline()}
				</button>
			</nav>
		</article>
	{/each}

	<button type="button" onclick={() => void invite($me.userId, $me.name)}>{m.invite()}</button>
	{#if link}
		<p>{m.invite_explain()}</p>
		<TextField label={m.invite_link()} value={link} readonly />
		<img src="data:image/svg+xml,{encodeURIComponent(renderSVG(link))}" alt={m.invite_qr()} />
	{/if}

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

<style>
	img {
		display: block;
		width: 16rem;
		margin-block: 1rem;
		/* A QR code needs a light surround to be read, also in dark mode. */
		background: white;
		padding: 0.5rem;
	}
</style>
