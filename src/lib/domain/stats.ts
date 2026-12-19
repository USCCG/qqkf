import { geoDistance } from 'd3-geo';
import type { Airport, Airports } from './airports.ts';
import { durationMinutes } from './duration.ts';
import type { Flight } from './flight.ts';

const earthRadiusKm = 6371;

/** Along the great circle. */
export function distanceKm(from: Airport, to: Airport): number {
	return geoDistance([from.lon, from.lat], [to.lon, to.lat]) * earthRadiusKm;
}

/** A name and how often it occurs, most frequent first. */
export type Ranking = [name: string, count: number][];

export interface Stats {
	flights: number;
	distanceKm: number;
	/** Only flights with both times count; `timedFlights` says how many those were. */
	minutes: number;
	timedFlights: number;
	airports: Ranking;
	countries: Ranking;
	airlines: Ranking;
	aircraft: Ranking;
	years: Ranking;
}

function rank(values: readonly (string | undefined)[]): Ranking {
	const counts = new Map<string, number>();
	for (const value of values) {
		if (value !== undefined) counts.set(value, (counts.get(value) ?? 0) + 1);
	}
	return [...counts].sort(([a, x], [b, y]) => y - x || a.localeCompare(b));
}

export function computeStats(flights: readonly Flight[], airports: Airports): Stats {
	const durations = flights.flatMap((flight) => durationMinutes(flight, airports) ?? []);
	const ends = flights.flatMap((flight) => [airports.get(flight.from), airports.get(flight.to)]);
	const distances = flights.map((flight) => {
		const [from, to] = [airports.get(flight.from), airports.get(flight.to)];
		return from && to ? distanceKm(from, to) : 0;
	});
	const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0);

	return {
		flights: flights.length,
		distanceKm: Math.round(sum(distances)),
		minutes: sum(durations),
		timedFlights: durations.length,
		airports: rank(ends.map((airport) => airport?.code)),
		countries: rank(ends.map((airport) => airport?.country)),
		airlines: rank(flights.map((flight) => flight.airline)),
		aircraft: rank(flights.map((flight) => flight.aircraftType)),
		years: rank(flights.map((flight) => flight.date.slice(0, 4))).sort(([a], [b]) =>
			b.localeCompare(a)
		)
	};
}
