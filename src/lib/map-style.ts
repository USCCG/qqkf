import type { StyleSpecification } from 'maplibre-gl';

/**
 * Leaves out every border: national, regional and disputed ones all come from the tiles'
 * `boundary` layer. Where borders run is contested, and a flight log need not take a side.
 */
export function withoutBoundaries(style: StyleSpecification): StyleSpecification {
	return {
		...style,
		layers: style.layers.filter(
			(layer) => !('source-layer' in layer) || layer['source-layer'] !== 'boundary'
		)
	};
}
