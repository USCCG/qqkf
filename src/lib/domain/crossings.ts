import type { Flight } from './flight.ts';

type Leg = Pick<Flight, 'date' | 'from' | 'to' | 'flightNumber'>;

/** A day on which two people were on the same flight, or passed through the same airport. */
export interface Crossing {
	date: string;
	kind: 'flight' | 'airport';
	/** "LHR–HND" for a flight, or an airport code. */
	place: string;
}

const flightKey = (leg: Leg): string => `${leg.date} ${leg.from}–${leg.to}`;

function sameFlight(a: Leg, b: Leg): boolean {
	const number = (leg: Leg): string | undefined => leg.flightNumber?.replace(' ', '');
	return flightKey(a) === flightKey(b) && number(a) !== undefined && number(a) === number(b);
}

/** Newest first. A shared flight is not also reported as a shared airport. */
export function crossings(mine: readonly Leg[], theirs: readonly Leg[]): Crossing[] {
	const found = new Map<string, Crossing>();
	const add = (crossing: Crossing): void => {
		found.set(`${crossing.kind} ${crossing.date} ${crossing.place}`, crossing);
	};
	for (const a of mine) {
		for (const b of theirs) {
			if (a.date !== b.date) continue;
			if (sameFlight(a, b)) {
				add({ date: a.date, kind: 'flight', place: `${a.from}–${a.to}` });
				continue;
			}
			for (const code of [a.from, a.to]) {
				if (code === b.from || code === b.to) add({ date: a.date, kind: 'airport', place: code });
			}
		}
	}
	return [...found.values()].sort((a, b) => b.date.localeCompare(a.date));
}
