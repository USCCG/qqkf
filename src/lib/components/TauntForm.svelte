<script lang="ts">
	import TextField from '#lib/components/TextField.svelte';
	import type { Metric } from '#lib/domain/scores.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { groups } from '#lib/social/client.ts';
	import { tauntLength } from '#lib/social/group-protocol.ts';

	interface Props {
		groupId: string;
		metric: Metric;
		posted: string;
	}

	let { groupId, metric, posted }: Props = $props();

	// Follows what is posted until the user types something else.
	let text = $derived(posted);

	async function post(event: SubmitEvent): Promise<void> {
		event.preventDefault();
		await (await groups()).setTaunt(groupId, metric, text);
	}
</script>

<form onsubmit={post}>
	<TextField label={m.taunt()} bind:value={text} maxlength={tauntLength} />
	<button type="submit">{m.taunt_post()}</button>
</form>
