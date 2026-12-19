import type { Flight, FlightDraft } from './flight.ts';

/** Same day and route; flight numbers, when both are known, must agree too. */
export function isSameFlight(a: FlightDraft, b: FlightDraft): boolean {
	const number = (flight: FlightDraft): string | undefined => flight.flightNumber?.replace(' ', '');
	const [first, second] = [number(a), number(b)];
	return (
		a.date === b.date &&
		a.from === b.from &&
		a.to === b.to &&
		(first === undefined || second === undefined || first === second)
	);
}

/**
 * Splits drafts into those not yet in the logbook and the rest. Each logged flight accounts for
 * only one draft, so two real flights on one day are not collapsed.
 */
export function findNew(
	logged: readonly Flight[],
	drafts: readonly FlightDraft[]
): { fresh: FlightDraft[]; duplicates: number } {
	const unmatched: FlightDraft[] = [...logged];
	const fresh = drafts.filter((draft) => {
		const match = unmatched.findIndex((flight) => isSameFlight(flight, draft));
		if (match === -1) return true;
		unmatched.splice(match, 1);
		return false;
	});
	return { fresh, duplicates: drafts.length - fresh.length };
}
