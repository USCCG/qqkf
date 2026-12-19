import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import { flightDraftSchema, flightRecordSchema, isFlight } from './flight.ts';

const draft = {
	date: '2026-03-01',
	from: 'lhr',
	to: 'HND',
	visibility: 'friends',
	source: 'manual'
} as const;

describe('flight schema', () => {
	it('normalises codes', () => {
		const flight = v.parse(flightDraftSchema, { ...draft, flightNumber: ' ba7 ' });
		expect(flight).toMatchObject({ from: 'LHR', flightNumber: 'BA7' });
	});

	it.each([
		['an impossible date', { date: '2026-02-30' }],
		['a four letter airport', { from: 'EGLL' }],
		['an unknown field', { bookingReference: 'ABC123' }],
		['an oversized note', { note: 'x'.repeat(2001) }]
	])('rejects %s', (_, change) => {
		expect(v.safeParse(flightDraftSchema, { ...draft, ...change }).success).toBe(false);
	});

	it('tells flights and tombstones apart', () => {
		const identity = { id: crypto.randomUUID(), updatedAt: 1 };
		const gone = v.parse(flightRecordSchema, { ...identity, deletedAt: 1 });
		expect(isFlight(gone)).toBe(false);
		expect(isFlight(v.parse(flightRecordSchema, { ...identity, ...draft }))).toBe(true);
	});
});
