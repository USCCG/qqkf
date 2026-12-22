<script lang="ts">
	import { onDestroy, tick } from 'svelte';
	import type { FlightFields } from '#lib/domain/form.ts';
	import { parseBoardingPass } from '#lib/import/bcbp.ts';
	import { m } from '#lib/paraglide/messages.js';

	let { onscan }: { onscan: (legs: Partial<FlightFields>[]) => void } = $props();

	let video = $state<HTMLVideoElement>();
	let stream = $state.raw<MediaStream>();
	let status = $state('');
	let opening = $state(false);
	let destroyed = false;

	// Edited by LLM, model GPT-6
	function stop(): void {
		opening = false;
		for (const track of stream?.getTracks() ?? []) track.stop();
		stream = undefined;
	}
	// Authored by LLM, model GPT-6
	onDestroy(() => {
		destroyed = true;
		stop();
	});

	// Edited by LLM, model GPT-6
	async function start(): Promise<void> {
		if (opening || stream) return;
		opening = true;
		status = '';
		let current: MediaStream | undefined;
		try {
			current = await navigator.mediaDevices.getUserMedia({
				video: { facingMode: 'environment', width: { ideal: 1920 } }
			});
			// The browser's permission prompt can outlive the Add page.
			stream = current;
			if (destroyed) {
				stop();
				return;
			}
			opening = false;
			await tick();
			if (!video || stream !== current) return;
			video.srcObject = current;
			await video.play();
			await watch(video, current);
		} catch {
			if (stream !== current) return;
			stop();
			status = m.camera_failed();
		}
	}

	/** Looks at one frame after another until a pass is read or the camera is stopped. */
	async function watch(source: HTMLVideoElement, current: MediaStream): Promise<void> {
		const { readBarcodeText } = await import('#lib/scan/barcode.lazy.ts');
		const canvas = document.createElement('canvas');
		const context = canvas.getContext('2d', { willReadFrequently: true });
		while (context && stream === current) {
			canvas.width = source.videoWidth;
			canvas.height = source.videoHeight;
			context.drawImage(source, 0, 0);
			const frame = context.getImageData(0, 0, canvas.width, canvas.height);
			const legs = (await readBarcodeText(frame)).flatMap((text) => parseBoardingPass(text));
			if (legs.length > 0 && stream === current) {
				stop();
				onscan(legs);
			}
			await new Promise((resolve) => setTimeout(resolve, 200));
		}
	}
</script>

{#if stream}
	<video bind:this={video} playsinline muted aria-label={m.camera_view()}></video>
	<button type="button" class="border" onclick={stop}>{m.camera_stop()}</button>
{:else}
	<button type="button" disabled={opening} onclick={() => void start()}>{m.scan_camera()}</button>
{/if}
<p aria-live="polite">{status}</p>

<style>
	video {
		display: block;
		width: 100%;
	}
</style>
