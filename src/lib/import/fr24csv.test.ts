import { describe, expect, it } from 'vitest';
import { parseFr24Csv } from './fr24csv.ts';

const header =
	'Date,"Flight number",From,To,"Dep time","Arr time",Duration,Airline,Aircraft,Registration,"Seat number","Seat type","Flight class","Flight reason",Note';
const fra = '"Frankfurt am Main / Frankfurt (FRA/EDDF)"';
const vko = '"Moscow / Vnukovo (VKO/UUWW)"';
const row = `2014-11-04,LH1472,${fra},${vko},20:25:00,00:40:00,02:15:00,"Lufthansa (LH/DLH)","Airbus A320 (A320)",D-AIZO,12A,1,2,1,"Hello, world"`;

describe('parseFr24Csv', () => {
	it('reads an export', () => {
		expect(parseFr24Csv(`\uFEFF${header}\n${row}\n`)).toEqual({
			skipped: 0,
			drafts: [
				{
					source: 'csv',
					visibility: 'friends',
					date: '2014-11-04',
					flightNumber: 'LH1472',
					from: 'FRA',
					to: 'VKO',
					departureTime: '20:25',
					arrivalTime: '00:40',
					airline: 'Lufthansa',
					aircraftType: 'Airbus A320',
					registration: 'D-AIZO',
					seat: '12A',
					note: 'Hello, world'
				}
			]
		});
	});

	it('keeps a flight with unreadable extras and counts rows without a route', () => {
		const odd = `2014-11-04,??,${fra},${vko},00:00:00,00:00:00,,,,,window,,,,`;
		const useless = `2014-11-04,,Somewhere,${vko},,,,,,,,,,,`;
		const result = parseFr24Csv([header, odd, useless].join('\n'));
		expect(result.skipped).toBe(1);
		expect(result.drafts).toEqual([
			{ source: 'csv', visibility: 'friends', date: '2014-11-04', from: 'FRA', to: 'VKO' }
		]);
	});

	it('rejects other files', () => {
		expect(() => parseFr24Csv('a,b\n1,2')).toThrow();
	});
});
