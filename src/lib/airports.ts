import { asset } from '$app/paths';
import { type Airports, parseAirports } from './domain/airports.ts';

let loading: Promise<Airports> | undefined;

/** Fetches the airport list once; a failed attempt can be retried. */
export function loadAirports(): Promise<Airports> {
	loading ??= fetch(asset('data/airports.json'))
		.then(async (response) => {
			if (!response.ok) throw new Error(`Airports: ${String(response.status)}`);
			return parseAirports(await response.json());
		})
		.catch((error: unknown) => {
			loading = undefined;
			throw error;
		});
	return loading;
}
