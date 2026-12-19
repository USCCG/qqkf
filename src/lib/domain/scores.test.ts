import { describe, expect, it } from 'vitest';
import { parseAirports } from './airports.ts';
import type { Flight } from './flight.ts';
import { computeScores } from './compute-scores.ts';
import { type Scores, winners } from './scores.ts';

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
	airline: 'BA',
	visibility: 'friends',
	source: 'manual'
};

describe('computeScores', () => {
	const flights: Flight[] = [
		flight,
		{ ...flight, date: '2025-03-02' },
		{ ...flight, date: '2026-12-01' },
		{ ...flight, visibility: 'private' }
	];

	it('counts flown, non-private flights of the period', () => {
		const scores = computeScores(flights, airports, '2026', '2026-06-01');
		expect(scores).toMatchObject({ flights: 1, airports: 2, countries: 2, airlines: 1 });
		expect(computeScores(flights, airports, 'all', '2026-06-01')['flights']).toBe(2);
	});
});

describe('King of Iron Butt', () => {
	const butt = (flights: Flight[]): number | undefined =>
		computeScores(flights, airports, 'all', '2026-06-01')['ironButt'];

	it('counts only long flights in economy', () => {
		const long: Flight = { ...flight, cabin: 'economy' };
		expect(butt([long, long, { ...flight, cabin: 'business' }, flight])).toBe(2);
		// A flight to an unknown airport has no known length.
		expect(butt([{ ...long, to: 'XXX' }])).toBe(0);
	});
});

describe('winners', () => {
	const member = (userId: string, flights: number): { userId: string; scores: Scores } => ({
		userId,
		scores: { flights }
	});

	it('names everyone with the highest total', () => {
		const members = [member('a', 3), member('b', 5), member('c', 5)];
		expect(winners(members, 'flights')).toEqual(['b', 'c']);
	});

	it('names nobody without competition or without anything to compare', () => {
		expect(winners([member('a', 3)], 'flights')).toEqual([]);
		expect(winners([member('a', 0), member('b', 0)], 'flights')).toEqual([]);
	});

	it('leaves out members whose app does not know the prize', () => {
		const old = { userId: 'c', scores: {} };
		expect(winners([member('a', 1), member('b', 2), old], 'flights')).toEqual(['b']);
		expect(winners([member('a', 1), old], 'flights')).toEqual([]);
	});
});
