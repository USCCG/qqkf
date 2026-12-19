import { decode, type Leg } from 'bcbp';
import type { Cabin } from '../domain/flight.ts';
import type { FlightFields } from '../domain/form.ts';

// IATA Bar Coded Boarding Pass (Resolution 792). Only the fields a flight needs are copied:
// passenger name, booking reference, ticket and frequent flyer numbers are dropped here
// and never leave this function.

const day = 24 * 60 * 60 * 1000;
/** Boarding passes are issued at most a few weeks before departure. */
const horizon = 30 * day;

const dayOfYear = (date: Date): number =>
	Math.round((date.getTime() - Date.UTC(date.getUTCFullYear(), 0, 0)) / day);
const dateOf = (year: number, ordinal: number): number => Date.UTC(year, 0, ordinal);

/**
 * A boarding pass gives the flight's day of the year but no year. The optional issue date has
 * the year's last digit; without it, take the latest such day that is not far in the future.
 */
export function inferDate(flight: Date, issued: Date | undefined, now: Date): string {
	const ordinal = dayOfYear(flight);
	const latest = now.getTime() + horizon;
	let year: number;
	if (issued && !Number.isNaN(issued.getTime())) {
		year = issued.getUTCFullYear();
		while (dateOf(year, dayOfYear(issued)) > latest) year -= 10;
		if (ordinal < dayOfYear(issued)) year += 1;
	} else {
		year = now.getUTCFullYear() + 1;
		while (dateOf(year, ordinal) > latest) year -= 1;
	}
	return new Date(dateOf(year, ordinal)).toISOString().slice(0, 10);
}

// Booking class letters vary between airlines, so only the unambiguous ones are mapped.
const cabinByCompartment: Partial<Record<string, Cabin>> = {
	F: 'first',
	J: 'business',
	C: 'business',
	W: 'premium',
	Y: 'economy'
};

function toFields(leg: Leg, issued: Date | undefined, now: Date): Partial<FlightFields> {
	const { departureAirport: from, arrivalAirport: to, flightDate } = leg;
	if (!from || !to || !flightDate || Number.isNaN(flightDate.getTime())) return {};
	const number = leg.flightNumber?.replace(/^0+/, '');
	const carrier = leg.operatingCarrierDesignator;
	const seat = leg.seatNumber?.replace(/^0+/, '');
	const cabin = cabinByCompartment[leg.compartmentCode ?? ''];
	return {
		source: 'boarding-pass',
		date: inferDate(flightDate, issued, now),
		from,
		to,
		...(carrier && number ? { flightNumber: `${carrier}${number}` } : {}),
		...(seat && /^\d+[A-Z]$/.test(seat) ? { seat } : {}),
		...(cabin ? { cabin } : {})
	};
}

/** One entry per leg; empty if the text is not a boarding pass. */
export function parseBoardingPass(text: string, now = new Date()): Partial<FlightFields>[] {
	if (!/^M[1-9]/.test(text)) return [];
	const { data } = decode(text, now.getUTCFullYear());
	return (data?.legs ?? [])
		.map((leg) => toFields(leg, data?.issuanceDate, now))
		.filter((fields) => Object.keys(fields).length > 0);
}
