import { describe, expect, it } from 'vitest';
import { parseAirports } from './airports.ts';
import { greatCircle, routeFeatures } from './routes.ts';

describe('routes', () => {
	it('crosses the date line without going the long way round', () => {
		const path = greatCircle([170, 0], [-170, 0]);
		expect(path[0]?.[0]).toBeCloseTo(170);
		expect(path.at(-1)?.[0]).toBeCloseTo(190);
	});

	it('draws each route and airport once, skipping unknown airports', () => {
		const airports = parseAirports([
			['LHR', '', '', 'GB', 51, 0, 'Europe/London', '', ''],
			['HND', '', '', 'JP', 35, 139, 'Asia/Tokyo', '', '']
		]);
		const flights = [
			{ from: 'LHR', to: 'HND' },
			{ from: 'HND', to: 'LHR' },
			{ from: 'LHR', to: 'ZZZ' }
		];
		const types = routeFeatures(flights, airports).features.map((f) => f.geometry.type);
		expect(types).toEqual(['LineString', 'Point', 'Point']);
	});
});
