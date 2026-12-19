<script lang="ts">
	import * as v from 'valibot';
	import { createBackup, restoreBackup } from '#lib/backup/logbook.ts';
	import {
		loadS3Config,
		type S3Config,
		s3ConfigSchema,
		saveS3Config
	} from '#lib/backup/s3-config.ts';
	import { syncBackup } from '#lib/backup/target.ts';
	import TextField from '#lib/components/TextField.svelte';
	import { m } from '#lib/paraglide/messages.js';

	let { passphrase }: { passphrase: string } = $props();

	const fields = $state<S3Config>(
		loadS3Config() ?? {
			endpoint: '',
			bucket: '',
			region: 'auto',
			accessKeyId: '',
			secretAccessKey: ''
		}
	);
	let status = $state('');
	let busy = $state(false);

	const inputs: [name: keyof S3Config, label: () => string, type: string][] = [
		['endpoint', m.s3_endpoint, 'url'],
		['bucket', m.s3_bucket, 'text'],
		['region', m.s3_region, 'text'],
		['accessKeyId', m.s3_access_key, 'text'],
		['secretAccessKey', m.s3_secret_key, 'password']
	];

	async function sync(event: SubmitEvent): Promise<void> {
		event.preventDefault();
		const config = v.safeParse(s3ConfigSchema, fields);
		// Cloud copies are always encrypted.
		if (!config.success) status = m.s3_incomplete();
		else if (passphrase === '') status = m.passphrase_needed();
		else {
			saveS3Config(config.output);
			busy = true;
			status = m.sync_busy();
			try {
				const { s3Target } = await import('#lib/backup/s3.lazy.ts');
				const count = await syncBackup(
					s3Target(config.output),
					(text) => restoreBackup(text, passphrase),
					() => createBackup(passphrase)
				);
				status = m.sync_done({ count });
			} catch {
				status = m.sync_failed();
			}
			busy = false;
		}
	}
</script>

<h3>{m.s3_title()}</h3>
<p>{m.s3_explain()}</p>
<form onsubmit={sync} novalidate>
	{#each inputs as [name, label, type] (name)}
		<TextField label={label()} {type} bind:value={fields[name]} autocomplete="off" />
	{/each}
	<button type="submit" disabled={busy}>{m.sync_now()}</button>
</form>
<p aria-live="polite">{status}</p>
