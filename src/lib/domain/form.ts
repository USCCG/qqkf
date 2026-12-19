import * as v from 'valibot';
import { type Cabin, type Flight, type FlightDraft, flightDraftSchema } from './flight.ts';

/** A flight as the form holds it: every field a string, empty meaning "not given". */
export interface FlightFields {
	date: string;
	from: string;
	to: string;
	flightNumber: string;
	departureTime: string;
	arrivalTime: string;
	airline: string;
	aircraftType: string;
	registration: string;
	seat: string;
	cabin: Cabin | '';
	note: string;
	visibility: FlightDraft['visibility'];
	source: FlightDraft['source'];
}

export type FieldName = keyof FlightFields;

export function emptyFields(initial: Partial<FlightFields> = {}): FlightFields {
	return {
		date: '',
		from: '',
		to: '',
		flightNumber: '',
		departureTime: '',
		arrivalTime: '',
		airline: '',
		aircraftType: '',
		registration: '',
		seat: '',
		cabin: '',
		note: '',
		visibility: 'friends',
		source: 'manual',
		...initial
	};
}

export type FormResult = { draft: FlightDraft } | { invalid: ReadonlySet<string> };

export function toDraft(fields: FlightFields): FormResult {
	const given = Object.fromEntries(
		Object.entries(fields).filter(([, value]) => String(value).trim() !== '')
	);
	const result = v.safeParse(flightDraftSchema, given);
	if (result.success) return { draft: result.output };
	return { invalid: new Set(result.issues.map((issue) => String(issue.path?.[0]?.key))) };
}

/** Fills the form with a stored flight, for editing. */
export function fromFlight(flight: Flight): FlightFields {
	const { id, updatedAt, ...draft } = flight;
	return emptyFields(draft);
}
