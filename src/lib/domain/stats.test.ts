import { describe, expect, it } from 'vitest';
import { parseAirports } from './airports.ts';
import type { Flight } from './flight.ts';
import { computeStats } from './stats.ts';

const airports = parseAirports([
	['LHR', '', '', 'GB', 51.4706, -0.4619, 'Europe/London', '', ''],
	['JFK', '', '', 'US', 40.6398, -73.7789, 'America/New_York', '', '']
]);
const flight: Flight = {
	id: '',
	updatedAt: 0,
	date: '2026-03-02',
	from: 'LHR',
	to: 'JFK',
	visibility: 'friends',
	source: 'manual'
};

describe('computeStats', () => {
	it('totals and ranks', () => {
		const stats = computeStats(
			[
				{ ...flight, departureTime: '10:00', arrivalTime: '13:00', airline: 'BA' },
				{ ...flight, date: '2025-01-01', from: 'JFK', to: 'LHR' }
			],
			airports
		);
		expect(stats.distanceKm).toBeGreaterThan(11_000);
		expect(stats.distanceKm).toBeLessThan(11_200);
		expect(stats).toMatchObject({ flights: 2, minutes: 8 * 60, timedFlights: 1 });
		expect(stats.airports).toEqual([
			['JFK', 2],
			['LHR', 2]
		]);
		expect(stats.airlines).toEqual([['BA', 1]]);
		expect(stats.years.map(([year]) => year)).toEqual(['2026', '2025']);
	});
});
