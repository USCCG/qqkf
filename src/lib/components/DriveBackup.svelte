<script lang="ts">
	import { driveTarget } from '#lib/backup/gdrive.ts';
	import { loadGoogleAuth, requestToken } from '#lib/backup/google-auth.ts';
	import { createBackup, restoreBackup } from '#lib/backup/logbook.ts';
	import { syncBackup } from '#lib/backup/target.ts';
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

	async function sync(): Promise<void> {
		if (passphrase === '') {
			status = m.passphrase_needed();
			return;
		}
		busy = true;
		status = m.sync_busy();
		try {
			const count = await syncBackup(
				driveTarget(await requestToken(clientId)),
				(text) => restoreBackup(text, passphrase),
				() => createBackup(passphrase)
			);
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
