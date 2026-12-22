<script lang="ts">
	import { renderSVG } from 'uqr';
	import TextField from '#lib/components/TextField.svelte';
	import { m } from '#lib/paraglide/messages.js';

	let { link }: { link: string } = $props();
	let status = $state('');

	// Authored by LLM, model GPT-6
	async function copy(): Promise<void> {
		try {
			await navigator.clipboard.writeText(link);
			status = m.invite_copied();
		} catch {
			status = m.invite_copy_help();
		}
	}
</script>

<TextField label={m.invite_link()} value={link} readonly />
<!-- Authored by LLM, model GPT-6 -->
<button type="button" class="border" onclick={() => void copy()}>{m.invite_copy()}</button>
<span aria-live="polite">{status}</span>
<img src="data:image/svg+xml,{encodeURIComponent(renderSVG(link))}" alt={m.invite_qr()} />

<style>
	img {
		display: block;
		width: min(100%, 16rem);
		margin-block: 1rem;
		/* A QR code needs a light surround to be read, also in dark mode. */
		background: white;
		padding: 0.5rem;
	}
</style>
