import { type Readable, readable } from 'svelte/store';
import { FlightStore } from './db/flights.ts';
import type { Flight } from './domain/flight.ts';

/** The app's one database connection. */
export const flights = new FlightStore();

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
