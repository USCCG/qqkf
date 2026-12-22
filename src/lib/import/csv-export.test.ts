import { describe, expect, it } from 'vitest';
import { parseAirports } from '../domain/airports.ts';
import type { Flight } from '../domain/flight.ts';
import { toCsv } from './csv-export.ts';
import { parseFr24Csv } from './fr24csv.ts';

const airports = parseAirports([
	['LHR', '', 'London', 'GB', 0, 0, 'Europe/London', '', 'EGLL'],
	['HND', '', 'Tokyo', 'JP', 0, 0, 'Asia/Tokyo', '', 'RJTT']
]);
const flight: Flight = {
	id: '00000000-0000-4000-8000-000000000000',
	updatedAt: 1,
	date: '2026-03-01',
	from: 'LHR',
	to: 'HND',
	departureTime: '09:00',
	arrivalTime: '06:00',
	airline: 'British Airways',
	note: 'window, "lovely"',
	visibility: 'private',
	cabin: 'economy',
	source: 'manual'
};

describe('toCsv', () => {
	it('can be imported again', () => {
		const { id, updatedAt, ...draft } = flight;
		expect(parseFr24Csv(toCsv([flight], airports)).drafts).toEqual([{ ...draft, source: 'csv' }]);
	});

	it('defuses formulae', () => {
		expect(toCsv([{ ...flight, note: '=1+1' }], airports)).toContain("'=1+1");
	});
});
