<script lang="ts">
	import NetworkSettings from '#lib/components/NetworkSettings.svelte';
	import { parseBackup, serializeBackup } from '#lib/domain/backup.ts';
	import { today } from '#lib/domain/logbook.ts';
	import { download } from '#lib/download.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { flights } from '#lib/store.ts';

	let status = $state('');

	async function exportFile(): Promise<void> {
		download(`flights-${today()}.json`, serializeBackup(await flights.records()));
	}

	async function importFile(input: HTMLInputElement): Promise<void> {
		const file = input.files?.[0];
		if (!file) return;
		try {
			const count = await flights.merge(parseBackup(await file.text()));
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
<button type="button" onclick={() => void exportFile()}>{m.export_file()}</button>
<label>
	{m.import_file()}
	<input
		type="file"
		accept="application/json,.json"
		onchange={(event) => void importFile(event.currentTarget)}
	/>
</label>
<p role="status">{status}</p>
<NetworkSettings />
