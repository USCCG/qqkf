import { m } from '../paraglide/messages.js';
import { getLocale } from '../paraglide/runtime.js';
import type { Airport } from './airports.ts';
import type { Cabin, Flight } from './flight.ts';

// Everything a group competes for. To add a prize, add it to `prizes` below and its texts to
// messages/en.json; scoring, sharing, ranking and trash talk follow from the list.

/** A flight with what can be derived from it, so that prizes need no data of their own. */
export interface Leg {
	flight: Flight;
	/** Missing when the airport list does not know the code. */
	from?: Airport;
	to?: Airport;
	/** Great-circle distance; 0 when an airport is unknown. */
	km: number;
	/** Only when both times are filled in. */
	minutes?: number;
}

export interface Prize {
	/** Sent to other members, so never change or reuse one. */
	id: string;
	title: () => string;
	/** What counts, where the title does not say. */
	about?: () => string;
	unit?: 'km' | 'minutes';
	/** Highest wins. Gets the member's flown, non-private flights of the season. */
	score: (legs: readonly Leg[]) => number;
}

/** A test for a single flight, to be combined in `countWhere`. */
export type Rule = (leg: Leg) => boolean;

export const inCabin =
	(cabin: Cabin): Rule =>
	(leg) =>
		leg.flight.cabin === cabin;

export const atLeastKm =
	(km: number): Rule =>
	(leg) =>
		leg.km >= km;

/** How many flights pass every rule. */
export const countWhere =
	(...rules: Rule[]): Prize['score'] =>
	(legs) =>
		legs.filter((leg) => rules.every((rule) => rule(leg))).length;

/**
 * Takes in US coast-to-coast (New York to San Francisco is about 4,150 km, to Los Angeles about
 * 3,980 km) and nearly every transatlantic and transpacific route.
 */
const longHaulKm = 3700;

const sum =
	(pick: (leg: Leg) => number): Prize['score'] =>
	(legs) =>
		legs.reduce((total, leg) => total + pick(leg), 0);

/** How many different values the flights have between them. */
const distinct =
	(pick: (leg: Leg) => (string | undefined)[]): Prize['score'] =>
	(legs) =>
		new Set(legs.flatMap(pick).filter((value) => value !== undefined)).size;

export const prizes: readonly Prize[] = [
	{ id: 'flights', title: m.stats_flights, score: (legs) => legs.length },
	{ id: 'distanceKm', title: m.stats_distance, unit: 'km', score: sum((leg) => leg.km) },
	{ id: 'minutes', title: m.metric_time, unit: 'minutes', score: sum((leg) => leg.minutes ?? 0) },
	{
		id: 'airports',
		title: m.stats_airports,
		score: distinct((leg) => [leg.from?.code, leg.to?.code])
	},
	{
		id: 'countries',
		title: m.stats_countries,
		score: distinct((leg) => [leg.from?.country, leg.to?.country])
	},
	{ id: 'airlines', title: m.metric_airlines, score: distinct((leg) => [leg.flight.airline]) },
	{
		id: 'ironButt',
		title: m.prize_iron_butt,
		about: () =>
			m.prize_iron_butt_about({ km: new Intl.NumberFormat(getLocale()).format(longHaulKm) }),
		score: countWhere(inCabin('economy'), atLeastKm(longHaulKm))
	}
];
