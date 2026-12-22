<script lang="ts">
	import { geoNaturalEarth1, geoPath } from 'd3-geo';
	import type { FeatureCollection } from 'geojson';
	import land from '#lib/assets/land.geojson?raw';
	import { m } from '#lib/paraglide/messages.js';

	let { layers }: { layers: { id: string; color: string; data: FeatureCollection }[] } = $props();

	// Natural Earth land polygons have no national or regional borders.
	const path = geoPath(geoNaturalEarth1());
	const shore = path(JSON.parse(land) as FeatureCollection);
</script>

<svg viewBox="0 0 960 500" role="img" aria-label={m.route_map()}>
	<path d={path({ type: 'Sphere' })} fill="var(--surface-container)" />
	<path d={shore} fill="var(--outline-variant)" />
	{#each layers as layer (layer.id)}
		<g fill={layer.color} stroke={layer.color}>
			{#each layer.data.features as feature (feature)}
				{#if feature.geometry.type === 'LineString'}
					<path d={path(feature)} fill="none" stroke-width="2" />
				{:else if feature.geometry.type === 'Point'}
					{@const [x, y] = path.centroid(feature)}
					<circle cx={x} cy={y} r="4">
						<title>{String(feature.properties?.['code'])}</title>
					</circle>
				{/if}
			{/each}
		</g>
	{/each}
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
		margin-block: 1rem;
	}
</style>
