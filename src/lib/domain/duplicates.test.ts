import { describe, expect, it } from 'vitest';
import { findNew } from './duplicates.ts';
import type { Flight, FlightDraft } from './flight.ts';

const draft: FlightDraft = {
	date: '2026-03-01',
	from: 'LHR',
	to: 'HND',
	flightNumber: 'BA7',
	visibility: 'friends',
	source: 'csv'
};
const logged: Flight = { ...draft, id: 'a', updatedAt: 0 };

describe('findNew', () => {
	it('skips what is already logged, once', () => {
		expect(findNew([logged], [draft, draft])).toEqual({ fresh: [draft], duplicates: 1 });
	});

	it('keeps a different flight number on the same route and day', () => {
		const other = { ...draft, flightNumber: 'BA5' };
		expect(findNew([logged], [other]).fresh).toEqual([other]);
	});
});
