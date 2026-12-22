import { type Readable, readable } from 'svelte/store';
import { FlightStore } from './db/flights.ts';
import type { Flight } from './domain/flight.ts';

/** The app's one database connection. */
export const flights = new FlightStore();

// A browser that lacks persistent storage can still save to IndexedDB.
// Authored by LLM, model GPT-6
export async function requestPersistence(): Promise<void> {
	try {
		await navigator.storage.persist();
	} catch {
		// The write has already succeeded. Keep the browser's default eviction policy.
	}
}

/** Every flight, kept current; undefined until first read from the database. */
export const logbook: Readable<Flight[] | undefined> = readable<Flight[] | undefined>(
	undefined,
	(set) => {
		const subscription = flights.watch().subscribe(set);
		return () => {
			subscription.unsubscribe();
		};
	}
);
