<script lang="ts">
	import TextField from '#lib/components/TextField.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { loadNetwork, recommendedRelays, saveNetwork } from '#lib/social/network.ts';
	import { fromFields, toFields } from '#lib/social/network-form.ts';

	const fields = $state(toFields(loadNetwork()));
	let status = $state('');

	function save(event: SubmitEvent): void {
		event.preventDefault();
		const network = fromFields(fields);
		if (network) saveNetwork(network);
		status = network ? m.network_saved() : m.network_invalid();
	}
</script>

<h2>{m.network()}</h2>
<article class="border round">
	<h3>{m.relays_recommended()}</h3>
	<p>{m.relays_recommended_help()}</p>
	<ul>
		{#each recommendedRelays as url (url)}
			<li><code>{url}</code></li>
		{/each}
	</ul>
	<button
		type="button"
		class="border"
		onclick={() => {
			fields.relays = recommendedRelays.join('\n');
			status = m.relays_filled();
		}}
	>
		{m.relays_use()}
	</button>
</article>
<form onsubmit={save}>
	<div class="field textarea label border">
		<textarea id="relays" placeholder=" " bind:value={fields.relays}></textarea>
		<label for="relays">{m.network_relays()}</label>
		<span class="helper">{m.network_relays_help()}</span>
	</div>
	<TextField label={m.turn_url()} bind:value={fields.turnUrl} />
	<TextField label={m.turn_user()} bind:value={fields.turnUser} autocomplete="off" />
	<TextField
		label={m.turn_password()}
		type="password"
		bind:value={fields.turnPassword}
		autocomplete="off"
	/>
	<button type="submit">{m.save()}</button>
</form>
<p aria-live="polite">{status}</p>
