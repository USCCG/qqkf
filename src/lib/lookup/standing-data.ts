import Papa from 'papaparse';
import * as v from 'valibot';
import type { Airports } from '../domain/airports.ts';
import type { FlightLookup, Route } from './lookup.ts';

// Community route data (CC0), one CSV file per airline. Only the airline is visible to the
// host, not the flight number. It can be out of date, so results only prefill the form.
const base = 'https://raw.githubusercontent.com/vradarserver/standing-data/main/routes/schema-01';

export const airlinesSchema = v.array(
	v.strictTuple([v.string() /* IATA */, v.string() /* ICAO */, v.string() /* name */])
);
export type Airlines = v.InferOutput<typeof airlinesSchema>;

const routeRows = v.array(v.object({ Number: v.string(), AirportCodes: v.string() }));

/** Splits "BA7" or "BAW0007" into the airline prefix and the number without leading zeros. */
export function splitFlightNumber(value: string): { prefix: string; number: string } | undefined {
	const match = /^([A-Z0-9]{2}|[A-Z]{3}) ?0*(\d{1,4}[A-Z]?)$/.exec(value.trim().toUpperCase());
	const [, prefix, number] = match ?? [];
	return prefix && number ? { prefix, number } : undefined;
}

export class StandingData implements FlightLookup {
	constructor(
		private readonly airlines: Airlines,
		private readonly airports: Airports,
		private readonly get: typeof fetch = (...args) => fetch(...args)
	) {}

	async route(flightNumber: string): Promise<Route[]> {
		const wanted = splitFlightNumber(flightNumber);
		if (!wanted) return [];
		const candidates = this.airlines.filter(
			([iata, icao]) => iata === wanted.prefix || icao === wanted.prefix
		);
		for (const [, icao, name] of candidates) {
			const legs = await this.#legs(icao, wanted.number);
			if (legs.length > 0) return legs.map((leg) => ({ ...leg, airline: name }));
		}
		return [];
	}

	async #legs(icao: string, number: string): Promise<{ from: string; to: string }[]> {
		const response = await this.get(`${base}/${icao.slice(0, 1)}/${icao}-all.csv`);
		if (response.status === 404) return [];
		if (!response.ok) throw new Error(`Routes: ${String(response.status)}`);
		const text = (await response.text()).replace(/^\uFEFF/, '');
		const rows = v.parse(routeRows, Papa.parse(text, { header: true, skipEmptyLines: true }).data);
		const stops = rows.find((row) => row.Number === number)?.AirportCodes.split('-') ?? [];

		const iata = new Map([...this.airports.values()].map((a) => [a.icao, a.code]));
		return stops.slice(1).flatMap((stop, index) => {
			const from = iata.get(stops[index] ?? '');
			const to = iata.get(stop);
			return from && to ? [{ from, to }] : [];
		});
	}
}
