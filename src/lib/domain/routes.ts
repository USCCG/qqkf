import { geoInterpolate } from 'd3-geo';
import type { Feature, FeatureCollection, LineString, Point, Position } from 'geojson';
import type { Airports } from './airports.ts';
import type { Flight } from './flight.ts';

export type RouteFeature = Feature<LineString | Point>;

const steps = 64;

/** The great circle between two points, with longitudes left continuous across ±180°. */
export function greatCircle(from: [number, number], to: [number, number]): Position[] {
	const along = geoInterpolate(from, to);
	let previous = from[0];
	return Array.from({ length: steps + 1 }, (_, step) => {
		const [lon, lat] = along(step / steps);
		previous = lon - 360 * Math.round((lon - previous) / 360);
		return [previous, lat];
	});
}

/** One line per pair of airports, however often flown, and one point per airport. */
export function routeFeatures(
	flights: readonly Pick<Flight, 'from' | 'to'>[],
	airports: Airports
): FeatureCollection<LineString | Point> {
	const lines = new Map<string, RouteFeature>();
	const points = new Map<string, RouteFeature>();
	for (const flight of flights) {
		const from = airports.get(flight.from);
		const to = airports.get(flight.to);
		if (!from || !to) continue;
		for (const { code, lon, lat } of [from, to]) {
			const geometry: Point = { type: 'Point', coordinates: [lon, lat] };
			points.set(code, { type: 'Feature', geometry, properties: { code } });
		}
		const coordinates = greatCircle([from.lon, from.lat], [to.lon, to.lat]);
		lines.set([from.code, to.code].sort().join('-'), {
			type: 'Feature',
			geometry: { type: 'LineString', coordinates },
			properties: {}
		});
	}
	return { type: 'FeatureCollection', features: [...lines.values(), ...points.values()] };
}
