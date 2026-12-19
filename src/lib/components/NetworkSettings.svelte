<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { loadNetwork, saveNetwork } from '#lib/social/network.ts';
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
<form onsubmit={save}>
	<label>{m.network_relays()} <textarea bind:value={fields.relays}></textarea></label>
	<label>{m.turn_url()} <input bind:value={fields.turnUrl} /></label>
	<label>{m.turn_user()} <input bind:value={fields.turnUser} autocomplete="off" /></label>
	<label>
		{m.turn_password()}
		<input type="password" bind:value={fields.turnPassword} autocomplete="off" />
	</label>
	<button type="submit">{m.save()}</button>
</form>
<p aria-live="polite">{status}</p>
