<script lang="ts">
	import { renderSVG } from 'uqr';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { SvelteURL } from 'svelte/reactivity';
	import { page } from '$app/state';
	import FriendList from '#lib/components/FriendList.svelte';
	import { live } from '#lib/live.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { createProfile, friendRequests, session, socialDb } from '#lib/social/client.ts';
	import { decodeInvite, encodeInvite } from '#lib/social/invite.ts';

	const me = live(async () => (await socialDb.profile.get('me')) ?? null);
	const incoming = $derived(decodeInvite(page.url.hash.replace('#invite=', '')));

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

	async function addIncoming(): Promise<void> {
		if (!incoming) return;
		await (await session()).addFromInvite(incoming, share);
		// Drop the secret from the address bar and history.
		await goto(resolve('/friends'), { replace: true });
	}
</script>

<h1>{m.friends()}</h1>
{#if $me === null}
	<form onsubmit={saveName}>
		<label>{m.your_name()} <input bind:value={name} maxlength="60" required /></label>
		<button type="submit">{m.save()}</button>
	</form>
{:else if $me}
	{#if incoming && incoming.userId !== $me.userId}
		<h2>{m.add_friend({ name: incoming.name })}</h2>
		<label><input type="checkbox" bind:checked={share} /> {m.share_my_flights()}</label>
		<button type="button" onclick={() => void addIncoming()}>{m.add()}</button>
	{/if}

	{#each $friendRequests as request (request.userId)}
		<h2>{m.friend_request({ name: request.name })}</h2>
		<label><input type="checkbox" bind:checked={share} /> {m.share_my_flights()}</label>
		<button type="button" onclick={() => void session().then((s) => s.accept(request, share))}>
			{m.accept()}
		</button>
		<button
			type="button"
			onclick={() => {
				void session().then((s) => {
					s.decline(request);
				});
			}}
		>
			{m.decline()}
		</button>
	{/each}

	<button type="button" onclick={() => void invite($me.userId, $me.name)}>{m.invite()}</button>
	{#if link}
		<p>{m.invite_explain()}</p>
		<label>{m.invite_link()} <input readonly value={link} /></label>
		<img src="data:image/svg+xml,{encodeURIComponent(renderSVG(link))}" alt={m.invite_qr()} />
	{/if}

	<FriendList />
	<p>{m.online_note()}</p>
{/if}

<style>
	img {
		display: block;
		width: 16rem;
	}
</style>
