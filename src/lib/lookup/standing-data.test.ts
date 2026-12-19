import { describe, expect, it } from 'vitest';
import { parseAirports } from '../domain/airports.ts';
import { splitFlightNumber, StandingData } from './standing-data.ts';

const airports = parseAirports([
	['LHR', '', '', 'GB', 0, 0, 'Europe/London', '', 'EGLL'],
	['SIN', '', '', 'SG', 0, 0, 'Asia/Singapore', '', 'WSSS'],
	['SYD', '', '', 'AU', 0, 0, 'Australia/Sydney', '', 'YSSY']
]);
const csv = `\uFEFFCallsign,Code,Number,AirlineCode,AirportCodes
BAW15,BAW,15,BAW,EGLL-WSSS-YSSY
`;
const serve = (status: number): typeof fetch => {
	return () => Promise.resolve(new Response(csv, { status }));
};
const lookup = (status = 200): StandingData =>
	new StandingData([['BA', 'BAW', 'British Airways']], airports, serve(status));

describe('StandingData', () => {
	it.each([
		['BA0015', 'BA', '15'],
		['baw 15', 'BAW', '15'],
		['U2123A', 'U2', '123A']
	])('splits %s', (value, prefix, number) => {
		expect(splitFlightNumber(value)).toEqual({ prefix, number });
	});

	it('returns each leg with IATA codes', async () => {
		expect(await lookup().route('BA15')).toEqual([
			{ from: 'LHR', to: 'SIN', airline: 'British Airways' },
			{ from: 'SIN', to: 'SYD', airline: 'British Airways' }
		]);
	});

	it('returns nothing for unknown flights and airlines', async () => {
		expect(await lookup().route('BA16')).toEqual([]);
		expect(await lookup().route('ZZ15')).toEqual([]);
		expect(await lookup(404).route('BA15')).toEqual([]);
	});

	it('reports a failing source', async () => {
		await expect(lookup(500).route('BA15')).rejects.toThrow();
	});
});
