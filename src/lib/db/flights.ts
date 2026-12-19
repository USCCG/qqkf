import { Dexie, type Table, type Observable, liveQuery } from 'dexie';
import * as v from 'valibot';
import { newerRecords } from '../domain/backup.ts';
import {
	type Flight,
	type FlightDraft,
	type FlightRecord,
	flightSchema,
	isFlight
} from '../domain/flight.ts';

export class FlightStore {
	readonly #db: Dexie & { flights: Table<FlightRecord, string> };

	constructor(name = 'quanqiukefei') {
		this.#db = new Dexie(name) as Dexie & { flights: Table<FlightRecord, string> };
		this.#db.version(1).stores({ flights: 'id' });
	}

	async add(draft: FlightDraft): Promise<Flight> {
		return this.#put(crypto.randomUUID(), draft);
	}

	/** All or nothing. */
	async addMany(drafts: readonly FlightDraft[]): Promise<void> {
		await this.#db.transaction('rw', this.#db.flights, async () => {
			for (const draft of drafts) await this.add(draft);
		});
	}

	/** Replaces the whole flight, so that cleared optional fields really disappear. */
	async update(id: string, draft: FlightDraft): Promise<Flight> {
		return this.#put(id, draft);
	}

	async remove(id: string): Promise<void> {
		const now = Date.now();
		await this.#db.flights.put({ id, updatedAt: now, deletedAt: now });
	}

	async get(id: string): Promise<Flight | undefined> {
		const record = await this.#db.flights.get(id);
		return record && isFlight(record) ? record : undefined;
	}

	/** All flights, newest first. */
	async list(): Promise<Flight[]> {
		const records = await this.#db.flights.toArray();
		return records
			.filter(isFlight)
			.sort((a, b) =>
				`${b.date} ${b.departureTime ?? ''}`.localeCompare(`${a.date} ${a.departureTime ?? ''}`)
			);
	}

	/** Every record, including tombstones, for backup. */
	async records(): Promise<FlightRecord[]> {
		return this.#db.flights.toArray();
	}

	/** Adds what is new or newer, keeping the rest. Returns how many records changed. */
	async merge(incoming: readonly FlightRecord[]): Promise<number> {
		return this.#db.transaction('rw', this.#db.flights, async () => {
			const changed = newerRecords(await this.records(), incoming);
			await this.#db.flights.bulkPut(changed);
			return changed.length;
		});
	}

	/** Emits the list now and again after every change, including changes from other tabs. */
	watch(): Observable<Flight[]> {
		return liveQuery(() => this.list());
	}

	close(): void {
		this.#db.close();
	}

	async #put(id: string, draft: FlightDraft): Promise<Flight> {
		const flight = v.parse(flightSchema, { ...draft, id, updatedAt: Date.now() });
		await this.#db.flights.put(flight);
		return flight;
	}
}
