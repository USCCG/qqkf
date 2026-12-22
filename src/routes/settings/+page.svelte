<script lang="ts">
	import { loadAirports } from '#lib/airports.ts';
	import { createBackup, restoreBackup } from '#lib/backup/logbook.ts';
	import S3Backup from '#lib/components/S3Backup.svelte';
	import DriveBackup from '#lib/components/DriveBackup.svelte';
	import NetworkSettings from '#lib/components/NetworkSettings.svelte';
	import { today } from '#lib/domain/logbook.ts';
	import { download } from '#lib/download.ts';
	import { flights } from '#lib/store.ts';
	import { toCsv } from '#lib/import/csv-export.ts';
	import TextField from '#lib/components/TextField.svelte';
	import { m } from '#lib/paraglide/messages.js';

	// Set at build time by whoever hosts the app; without it Drive is not offered.
	const driveClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
	const sourceUrl = import.meta.env.VITE_SOURCE_URL;
	let status = $state('');
	let passphrase = $state('');

	// Edited by LLM, model GPT-6
	async function exportFile(): Promise<void> {
		status = '';
		try {
			download(`flights-${today()}.json`, await createBackup(passphrase));
		} catch {
			status = m.export_failed();
		}
	}

	// Edited by LLM, model GPT-6
	async function exportCsv(): Promise<void> {
		status = '';
		try {
			const text = toCsv(await flights.list(), await loadAirports());
			download(`flights-${today()}.csv`, text, 'text/csv');
		} catch {
			status = m.export_failed();
		}
	}

	async function importFile(input: HTMLInputElement): Promise<void> {
		const file = input.files?.[0];
		if (!file) return;
		try {
			const count = await restoreBackup(await file.text(), passphrase);
			status = m.imported({ count });
		} catch {
			status = m.import_failed();
		}
		// So that choosing the same file again is noticed.
		input.value = '';
	}
</script>

<h1>{m.settings()}</h1>
<h2>{m.backup()}</h2>
<p>{m.backup_identity()}</p>
<TextField label={m.passphrase()} type="password" bind:value={passphrase} autocomplete="off" />
<p>{passphrase ? m.passphrase_explain() : m.backup_plain()}</p>
<nav class="wrap">
	<button type="button" onclick={() => void exportFile()}>
		{passphrase ? m.export_encrypted() : m.export_file()}
	</button>
	<label class="button border">
		<span>{m.import_file()}</span>
		<input
			type="file"
			accept="application/json,.json"
			onchange={(event) => void importFile(event.currentTarget)}
		/>
	</label>
</nav>
<p role="status">{status}</p>
<p>{m.backup_csv()}</p>
<button type="button" class="border" onclick={() => void exportCsv()}>{m.export_csv()}</button>
<S3Backup {passphrase} />
{#if driveClientId}
	<DriveBackup clientId={driveClientId} {passphrase} />
{/if}
<NetworkSettings />
{#if sourceUrl}
	<a
		class="link"
		href={sourceUrl}
		rel="external"
		download={sourceUrl.endsWith('.zip') ? 'source.zip' : undefined}
	>
		{m.source_code()}
	</a>
{/if}
