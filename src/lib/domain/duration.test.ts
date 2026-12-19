import { describe, expect, it } from 'vitest';
import { parseAirports } from './airports.ts';
import { durationMinutes } from './duration.ts';
import type { Flight } from './flight.ts';

const airports = parseAirports([
	['LHR', '', '', 'GB', 0, 0, 'Europe/London', '', ''],
	['HND', '', '', 'JP', 0, 0, 'Asia/Tokyo', '', ''],
	['AKL', '', '', 'NZ', 0, 0, 'Pacific/Auckland', '', ''],
	['HNL', '', '', 'US', 0, 0, 'Pacific/Honolulu', '', '']
]);

const minutes = (
	from: string,
	to: string,
	departureTime: string,
	arrivalTime: string
): number | undefined => {
	const flight: Flight = {
		id: '',
		updatedAt: 0,
		date: '2026-03-01',
		from,
		to,
		departureTime,
		arrivalTime,
		visibility: 'friends',
		source: 'manual'
	};
	return durationMinutes(flight, airports);
};

describe('durationMinutes', () => {
	it.each([
		['overnight eastbound', 'LHR', 'HND', '09:00', '06:00', 12 * 60],
		['arriving the previous local day', 'AKL', 'HNL', '00:30', '10:30', 9 * 60],
		['arriving two local days later', 'HNL', 'AKL', '23:00', '07:00', 9 * 60]
	])('handles a flight %s', (_, from, to, departure, arrival, expected) => {
		expect(minutes(from, to, departure, arrival)).toBe(expected);
	});

	it('is unknown for an unknown airport', () => {
		expect(minutes('LHR', 'ZZZ', '09:00', '10:00')).toBeUndefined();
	});
});
