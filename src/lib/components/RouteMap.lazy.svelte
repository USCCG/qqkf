<script lang="ts" module>
	import { setWorkerUrl } from 'maplibre-gl';
	import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
	import 'maplibre-gl/dist/maplibre-gl.css';

	setWorkerUrl(workerUrl);
</script>

<script lang="ts">
	// MapLibre is large, so only load this component with `await import()`.
	import type { FeatureCollection } from 'geojson';
	import { CircleLayer, GeoJSONSource, LineLayer, MapLibre, Projection } from 'svelte-maplibre-gl';
	import { withoutBoundaries } from '#lib/map-style.ts';

	interface Props {
		/** Each set of routes is drawn in its own colour. */
		layers: { id: string; color: string; data: FeatureCollection }[];
		onfailed: () => void;
	}

	let { layers, onfailed }: Props = $props();
	let loaded = false;

	// Authored by LLM, model GPT-6
	function ready(): void {
		loaded = true;
	}

	// Authored by LLM, model GPT-6
	function failed(): void {
		// A missing tile after startup should not take a working globe away.
		if (!loaded) onfailed();
	}

	/** Start the globe turned towards the first airport shown, not the middle of nowhere. */
	const center = (): [number, number] => {
		for (const { data } of layers) {
			for (const { geometry } of data.features) {
				const [lon, lat] = geometry.type === 'Point' ? geometry.coordinates : [];
				if (lon !== undefined && lat !== undefined) return [lon, lat];
			}
		}
		return [0, 20];
	};
</script>

<MapLibre
	class="route-map"
	onload={ready}
	onerror={failed}
	style="https://tiles.openfreemap.org/styles/positron"
	transformStyle={(_previous, next) => withoutBoundaries(next)}
	center={center()}
	zoom={1.5}
	autoloadGlobalCss={false}
>
	<Projection type="globe" />
	{#each layers as layer (layer.id)}
		<GeoJSONSource id={layer.id} data={layer.data}>
			<LineLayer
				filter={['==', ['geometry-type'], 'LineString']}
				paint={{ 'line-color': layer.color, 'line-width': 2 }}
			/>
			<CircleLayer
				filter={['==', ['geometry-type'], 'Point']}
				paint={{ 'circle-color': layer.color, 'circle-radius': 4 }}
			/>
		</GeoJSONSource>
	{/each}
</MapLibre>

<style>
	:global(.route-map) {
		height: 70vh;
	}
</style>
