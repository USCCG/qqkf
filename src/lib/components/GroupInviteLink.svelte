<script lang="ts">
	import { renderSVG } from 'uqr';
	import { resolve } from '$app/paths';
	import { SvelteURL } from 'svelte/reactivity';
	import TextField from '#lib/components/TextField.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { Group } from '#lib/social/db.ts';
	import { encodeGroupInvite } from '#lib/social/group-invite.ts';

	let { group }: { group: Group } = $props();

	let link = $state('');

	function invite(): void {
		const { hostId, name, period, secret } = group;
		const code = encodeGroupInvite({ hostId, group: name, period, secret });
		link = new SvelteURL(`${resolve('/friends')}#group=${code}`, location.href).href;
	}
</script>

<button type="button" onclick={invite}>{m.group_invite()}</button>
{#if link}
	<p>{m.group_invite_explain()}</p>
	<TextField label={m.invite_link()} value={link} readonly />
	<img src="data:image/svg+xml,{encodeURIComponent(renderSVG(link))}" alt={m.invite_qr()} />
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
