<script lang="ts">
	import type { FlightFields } from '#lib/domain/form.ts';
	import { parseBoardingPass } from '#lib/import/bcbp.ts';
	import { m } from '#lib/paraglide/messages.js';

	let { onscan }: { onscan: (legs: Partial<FlightFields>[]) => void } = $props();

	let status = $state('');

	async function scan(input: HTMLInputElement): Promise<void> {
		const file = input.files?.[0];
		if (!file) return;
		status = m.scanning();
		try {
			const { readBarcodeText } = await import('#lib/scan/barcode.lazy.ts');
			const legs = (await readBarcodeText(file)).flatMap((text) => parseBoardingPass(text));
			status = legs.length > 0 ? '' : m.scan_nothing();
			if (legs.length > 0) onscan(legs);
		} catch {
			status = m.scan_failed();
		}
		input.value = '';
	}
</script>

<label class="button border">
	<span>{m.scan_image()}</span>
	<input type="file" accept="image/*" onchange={(event) => void scan(event.currentTarget)} />
</label>
<p aria-live="polite">{status}</p>
