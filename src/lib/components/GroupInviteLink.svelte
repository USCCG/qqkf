<script lang="ts">
	import { resolve } from '$app/paths';
	import { SvelteURL } from 'svelte/reactivity';
	import InviteLink from '#lib/components/InviteLink.svelte';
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
	<InviteLink {link} />
{/if}
