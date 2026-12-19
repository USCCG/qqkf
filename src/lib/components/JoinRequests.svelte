<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { groups, joinRequests, socialDb } from '#lib/social/client.ts';
	import { live } from '#lib/live.ts';

	/** Without a group id, requests for every group are listed. */
	let { groupId }: { groupId?: string } = $props();

	const all = live(() => socialDb.groups.toArray());
	const shown = $derived($joinRequests.filter((r) => !groupId || r.groupId === groupId));
</script>

{#each shown as request (request.groupId + request.userId)}
	{@const group = $all?.find((g) => g.id === request.groupId)?.name ?? ''}
	<article class="round secondary-container">
		<h2>{m.join_request({ name: request.name, group })}</h2>
		<nav>
			<button type="button" onclick={() => void groups().then((s) => s.accept(request))}>
				{m.accept()}
			</button>
			<button
				type="button"
				class="border"
				onclick={() => {
					void groups().then((s) => {
						s.decline(request);
					});
				}}
			>
				{m.decline()}
			</button>
		</nav>
	</article>
{/each}
