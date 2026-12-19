import { describe, expect, it } from 'vitest';
import { crossings } from './crossings.ts';

const leg = { date: '2026-03-01', from: 'LHR', to: 'HND', flightNumber: 'BA7' };

describe('crossings', () => {
	it('reports a shared flight once', () => {
		expect(crossings([leg], [{ ...leg, flightNumber: 'BA 7' }])).toEqual([
			{ date: '2026-03-01', kind: 'flight', place: 'LHR–HND' }
		]);
	});

	it('reports a shared airport on the same day only', () => {
		const other = { date: '2026-03-01', from: 'SIN', to: 'HND' };
		expect(crossings([leg], [other])).toEqual([
			{ date: '2026-03-01', kind: 'airport', place: 'HND' }
		]);
		expect(crossings([leg], [{ ...other, date: '2026-03-02' }])).toEqual([]);
	});
});
