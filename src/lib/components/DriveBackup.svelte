<script lang="ts">
	import { driveTarget } from '#lib/backup/gdrive.ts';
	import { loadGoogleAuth, requestToken } from '#lib/backup/google-auth.ts';
	import { syncLogbook } from '#lib/backup/logbook.ts';
	import { m } from '#lib/paraglide/messages.js';

	let { clientId, passphrase }: { clientId: string; passphrase: string } = $props();

	let ready = $state(false);
	let busy = $state(false);
	let status = $state('');

	async function connect(): Promise<void> {
		try {
			await loadGoogleAuth();
			ready = true;
			status = '';
		} catch {
			status = m.sync_failed();
		}
	}

	// Edited by LLM, model GPT-6
	async function sync(): Promise<void> {
		const password = passphrase;
		if (password === '') {
			status = m.passphrase_needed();
			return;
		}
		busy = true;
		status = m.sync_busy();
		try {
			const count = await syncLogbook(driveTarget(await requestToken(clientId)), password);
			status = m.sync_done({ count });
		} catch {
			status = m.sync_failed();
		}
		busy = false;
	}
</script>

<h3>{m.drive_title()}</h3>
<p>{m.drive_explain()}</p>
{#if ready}
	<button type="button" disabled={busy} onclick={() => void sync()}>{m.drive_sync()}</button>
{:else}
	<button type="button" onclick={() => void connect()}>{m.drive_connect()}</button>
{/if}
<p aria-live="polite">{status}</p>
