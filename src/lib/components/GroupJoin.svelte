<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { groups } from '#lib/social/client.ts';
	import type { GroupInvite } from '#lib/social/group-invite.ts';

	let { invite, ondismiss }: { invite: GroupInvite; ondismiss: () => void } = $props();

	async function join(): Promise<void> {
		const id = await (await groups()).joinGroup(invite);
		// Leaving the page also drops the secret from the address bar and history.
		await goto(resolve('/groups/[id]', { id }), { replace: true });
	}
</script>

<article class="round secondary-container">
	<h2>{m.group_join({ name: invite.group })}</h2>
	<p>{m.group_join_explain()}</p>
	<nav>
		<button type="button" onclick={() => void join()}>{m.join()}</button>
		<button type="button" class="border" onclick={ondismiss}>{m.cancel()}</button>
	</nav>
</article>
