import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import type { Flight } from '../domain/flight.ts';
import { messageSchema, shareable } from './protocol.ts';

const flight: Flight = {
	id: '00000000-0000-4000-8000-000000000000',
	updatedAt: 1,
	date: '2026-03-01',
	from: 'LHR',
	to: 'HND',
	seat: '12A',
	note: 'secret',
	visibility: 'friends',
	source: 'manual'
};

describe('protocol', () => {
	it('shares no private flights, seats or notes', () => {
		const shared = shareable([flight, { ...flight, visibility: 'private' }]);
		expect(shared).toEqual([{ id: flight.id, date: '2026-03-01', from: 'LHR', to: 'HND' }]);
	});

	it('drops unexpected fields from a peer', () => {
		const message = { type: 'snapshot', name: 'A', flights: [{ ...flight, evil: 1 }] };
		const parsed = v.parse(messageSchema, message);
		expect(JSON.stringify(parsed)).not.toMatch(/evil|secret/);
	});

	it.each([null, {}, { type: 'hello', name: '' }, { type: 'snapshot', name: 'A', flights: [{}] }])(
		'rejects %j',
		(message) => {
			expect(v.safeParse(messageSchema, message).success).toBe(false);
		}
	);
});
