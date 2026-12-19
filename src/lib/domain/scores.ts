import * as v from 'valibot';
import type { Airports } from './airports.ts';
import type { Flight } from './flight.ts';
import { today } from './logbook.ts';
import { computeStats } from './stats.ts';

// What group members are compared on. Totals only, so that no flight has to be shared.

export const metrics = [
	'flights',
	'distanceKm',
	'minutes',
	'airports',
	'countries',
	'airlines'
] as const;
export type Metric = (typeof metrics)[number];

const total = v.pipe(v.number(), v.safeInteger(), v.minValue(0));
export const scoresSchema = v.object(v.entriesFromList(metrics, total));
export type Scores = v.InferOutput<typeof scoresSchema>;

/** A group competes over one calendar year, or over everything. */
export const periodSchema = v.union([v.literal('all'), v.pipe(v.string(), v.regex(/^\d{4}$/))]);
export type Period = v.InferOutput<typeof periodSchema>;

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

/** Everyone sharing the highest total. Nobody wins alone, or with nothing. */
export function winners(
	members: readonly { userId: string; scores: Scores }[],
	metric: Metric
): string[] {
	if (members.length < 2) return [];
	const best = Math.max(...members.map((member) => member.scores[metric]));
	if (best === 0) return [];
	return members.filter((member) => member.scores[metric] === best).map((member) => member.userId);
}
