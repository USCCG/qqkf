import type { Flight } from './flight.ts';

/** Today's date as the user's own calendar shows it, as YYYY-MM-DD. */
export function today(now = new Date()): string {
	const pad = (n: number): string => String(n).padStart(2, '0');
	return `${String(now.getFullYear())}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Splits a newest-first list; upcoming flights are returned soonest first. */
export function splitByDate<T extends Pick<Flight, 'date'>>(
	flights: readonly T[],
	on = today()
): { upcoming: T[]; past: T[] } {
	return {
		upcoming: flights.filter((flight) => flight.date >= on).reverse(),
		past: flights.filter((flight) => flight.date < on)
	};
}
