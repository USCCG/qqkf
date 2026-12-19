import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import type { FlightDraft } from '../domain/flight.ts';
import { FlightStore } from './flights.ts';

const draft: FlightDraft = {
	date: '2026-03-01',
	from: 'LHR',
	to: 'HND',
	note: 'window',
	visibility: 'friends',
	source: 'manual'
};

let store: FlightStore;
afterEach(() => {
	store.close();
});
const open = (): FlightStore => (store = new FlightStore(crypto.randomUUID()));

describe('FlightStore', () => {
	it('lists flights newest first', async () => {
		const flights = open();
		await flights.add(draft);
		await flights.add({ ...draft, date: '2026-05-01' });
		expect((await flights.list()).map((f) => f.date)).toEqual(['2026-05-01', '2026-03-01']);
	});

	it('drops fields that an update leaves out', async () => {
		const flights = open();
		const { id } = await flights.add(draft);
		await flights.update(id, { ...draft, note: 'aisle' });
		const { note, ...withoutNote } = draft;
		await flights.update(id, withoutNote);
		expect(await flights.get(id)).not.toHaveProperty('note');
	});

	it('hides removed flights', async () => {
		const flights = open();
		const { id } = await flights.add(draft);
		await flights.remove(id);
		expect(await flights.get(id)).toBeUndefined();
		expect(await flights.list()).toEqual([]);
	});

	it('refuses invalid data', async () => {
		await expect(open().add({ ...draft, to: 'nowhere' })).rejects.toThrow();
	});
});
