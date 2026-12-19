import type { Airports } from './airports.ts';
import { durationMinutes } from './duration.ts';
import type { Flight } from './flight.ts';
import { today } from './logbook.ts';
import { type Leg, type Prize, prizes } from './prizes.ts';
import type { Period, Scores } from './scores.ts';
import { distanceKm } from './stats.ts';

function toLeg(flight: Flight, airports: Airports): Leg {
	const from = airports.get(flight.from);
	const to = airports.get(flight.to);
	const minutes = durationMinutes(flight, airports);
	return {
		flight,
		km: from && to ? distanceKm(from, to) : 0,
		...(from ? { from } : {}),
		...(to ? { to } : {}),
		...(minutes === undefined ? {} : { minutes })
	};
}

/** Flights still ahead and private flights do not count. */
export function computeScores(
	flights: readonly Flight[],
	airports: Airports,
	period: Period,
	on = today(),
	competing: readonly Prize[] = prizes
): Scores {
	const legs = flights
		.filter(
			(flight) =>
				flight.visibility === 'friends' &&
				flight.date <= on &&
				(period === 'all' || flight.date.startsWith(period))
		)
		.map((flight) => toLeg(flight, airports));
	return Object.fromEntries(competing.map((prize) => [prize.id, Math.round(prize.score(legs))]));
}
