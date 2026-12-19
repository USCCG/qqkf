import type { StyleSpecification } from 'maplibre-gl';
import { describe, expect, it } from 'vitest';
import { withoutBoundaries } from './map-style.ts';

describe('withoutBoundaries', () => {
	it('drops border layers, whatever they are called, and keeps the rest', () => {
		const style: StyleSpecification = {
			version: 8,
			sources: {},
			layers: [
				{ id: 'background', type: 'background' },
				{ id: 'water', type: 'fill', source: 'map', 'source-layer': 'water' },
				{ id: 'boundary_2', type: 'line', source: 'map', 'source-layer': 'boundary' },
				{ id: 'claims', type: 'line', source: 'map', 'source-layer': 'boundary' }
			]
		};
		expect(withoutBoundaries(style).layers.map((layer) => layer.id)).toEqual([
			'background',
			'water'
		]);
	});
});
