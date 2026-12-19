import { encode, type Leg } from 'bcbp';
import { describe, expect, it } from 'vitest';
import { parseBoardingPass } from './bcbp.ts';

const now = new Date('2026-12-19T00:00:00Z');
const leg: Leg = {
	operatingCarrierPNR: 'SECRET1',
	departureAirport: 'YUL',
	arrivalAirport: 'FRA',
	operatingCarrierDesignator: 'AC',
	flightNumber: '0834',
	flightDate: new Date('2026-11-22T00:00:00Z'),
	compartmentCode: 'J',
	seatNumber: '001A'
};
const pass = (legs: Leg[], issuanceDate?: Date): string =>
	encode({
		data: { passengerName: 'DOE/JANE', legs, ...(issuanceDate ? { issuanceDate } : {}) }
	});

describe('parseBoardingPass', () => {
	it('reads the flight and nothing personal', () => {
		const fields = parseBoardingPass(pass([leg]), now);
		expect(fields).toEqual([
			{
				source: 'boarding-pass',
				date: '2026-11-22',
				from: 'YUL',
				to: 'FRA',
				flightNumber: 'AC834',
				seat: '1A',
				cabin: 'business'
			}
		]);
		expect(JSON.stringify(fields)).not.toMatch(/DOE|SECRET/);
	});

	it('reads every leg', () => {
		const back = { ...leg, departureAirport: 'FRA', arrivalAirport: 'YUL' };
		expect(parseBoardingPass(pass([leg, back]), now).map((f) => f.from)).toEqual(['YUL', 'FRA']);
	});

	it.each([
		['the latest past day without an issue date', '2026-01-25', undefined, '2026-01-25'],
		['a near future day without an issue date', '2027-01-05', undefined, '2027-01-05'],
		['the year of the issue date', '2023-05-02', '2023-05-01', '2023-05-02'],
		['the year after a December issue date', '2024-01-02', '2023-12-30', '2024-01-02']
	])('infers %s', (_, flown, issued, expected) => {
		const text = pass(
			[{ ...leg, flightDate: new Date(flown) }],
			issued === undefined ? undefined : new Date(issued)
		);
		expect(parseBoardingPass(text, now)[0]?.date).toBe(expected);
	});

	it.each(['', 'https://example.org', 'M1 garbage'])('ignores %j', (text) => {
		expect(parseBoardingPass(text, now)).toEqual([]);
	});
});
