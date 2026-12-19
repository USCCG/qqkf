import type { Airports } from './airports.ts';
import type { Flight } from './flight.ts';
import { today } from './logbook.ts';
import type { Period, Scores } from './scores.ts';
import { computeStats } from './stats.ts';

/** Flights still ahead and private flights do not count. */
export function computeScores(
	flights: readonly Flight[],
	airports: Airports,
	period: Period,
	on = today()
): Scores {
	const stats = computeStats(
		flights.filter(
			(flight) =>
				flight.visibility === 'friends' &&
				flight.date <= on &&
				(period === 'all' || flight.date.startsWith(period))
		),
		airports
	);
	return {
		flights: stats.flights,
		distanceKm: stats.distanceKm,
		minutes: stats.minutes,
		airports: stats.airports.length,
		countries: stats.countries.length,
		airlines: stats.airlines.length
	};
}
