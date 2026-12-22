<script lang="ts">
	import { findNew } from '#lib/domain/duplicates.ts';
	import type { FlightDraft } from '#lib/domain/flight.ts';
	import { parseFr24Csv } from '#lib/import/fr24csv.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { flights, requestPersistence } from '#lib/store.ts';

	let preview = $state.raw<{ fresh: FlightDraft[]; duplicates: number; skipped: number }>();
	let status = $state('');
	let makePrivate = $state(false);
	let saving = $state(false);

	// Edited by LLM, model GPT-6
	async function choose(input: HTMLInputElement): Promise<void> {
		const file = input.files?.[0];
		if (!file) return;
		preview = undefined;
		makePrivate = false;
		status = '';
		try {
			const { drafts, skipped } = parseFr24Csv(await file.text());
			preview = { ...findNew(await flights.list(), drafts), skipped };
		} catch {
			status = m.csv_failed();
		}
		input.value = '';
	}

	// Edited by LLM, model GPT-6
	async function confirm(drafts: FlightDraft[]): Promise<void> {
		saving = true;
		status = '';
		try {
			// Authored by LLM, model GPT-6
			const batch = makePrivate
				? drafts.map((draft) => ({ ...draft, visibility: 'private' as const }))
				: drafts;
			await flights.addMany(batch);
			void requestPersistence();
			status = m.imported({ count: drafts.length });
			preview = undefined;
		} catch {
			status = m.save_failed();
		} finally {
			saving = false;
		}
	}
</script>

<label class="button border">
	<span>{m.csv_choose()}</span>
	<input
		type="file"
		disabled={saving}
		accept=".csv,text/csv"
		onchange={(e) => void choose(e.currentTarget)}
	/>
</label>
{#if preview}
	<p>{m.csv_preview({ ...preview, fresh: preview.fresh.length })}</p>
	{#if preview.fresh.length > 0}
		<label class="checkbox">
			<input type="checkbox" disabled={saving} bind:checked={makePrivate} />
			<span>{m.csv_private()}</span>
		</label>
		<p>{m.csv_sharing()}</p>
		<button type="button" disabled={saving} onclick={() => void confirm(preview?.fresh ?? [])}>
			{m.csv_confirm()}
		</button>
	{/if}
{/if}
<p aria-live="polite">{status}</p>
