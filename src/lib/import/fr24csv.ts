import Papa from 'papaparse';
import * as v from 'valibot';
import { cabins, type FlightDraft } from '../domain/flight.ts';
import { emptyFields, type FlightFields, toDraft } from '../domain/form.ts';

// The CSV that myFlightradar24 exports.

const column = v.optional(v.pipe(v.string(), v.trim()), '');
const rowSchema = v.object({
	Date: column,
	'Flight number': column,
	From: column,
	To: column,
	'Dep time': column,
	'Arr time': column,
	Airline: column,
	Aircraft: column,
	Registration: column,
	'Seat number': column,
	Note: column,
	'Quanqiukefei visibility': v.optional(v.pipe(v.string(), v.trim())),
	'Quanqiukefei cabin': v.fallback(v.picklist([...cabins, '']), '')
});
type Row = v.InferOutput<typeof rowSchema>;

/** "Frankfurt am Main / Frankfurt (FRA/EDDF)" gives "FRA". */
const airport = (value: string): string => /\(([A-Z]{3})\//.exec(value)?.[1] ?? '';
/** "Lufthansa (LH/DLH)" gives "Lufthansa". */
const withoutCodes = (value: string): string => value.replace(/\s*\([^()]*\)\s*$/, '');

// Edited by LLM, model GPT-6
function toFields(row: Row): FlightFields {
	const departure = row['Dep time'].slice(0, 5);
	const arrival = row['Arr time'].slice(0, 5);
	// Both at midnight is how an export without times looks.
	const timed = departure !== '00:00' || arrival !== '00:00';
	// Only our own export has an explicit cabin. FR24's numeric "Flight class" is undocumented.
	const visibility = row['Quanqiukefei visibility'];
	return emptyFields({
		source: 'csv',
		visibility: visibility === undefined || visibility === 'friends' ? 'friends' : 'private',
		cabin: row['Quanqiukefei cabin'],
		date: row.Date,
		from: airport(row.From),
		to: airport(row.To),
		flightNumber: row['Flight number'],
		departureTime: timed ? departure : '',
		arrivalTime: timed ? arrival : '',
		airline: withoutCodes(row.Airline),
		aircraftType: withoutCodes(row.Aircraft),
		registration: row.Registration,
		seat: row['Seat number'],
		note: row.Note
	});
}

const required = ['date', 'from', 'to'];

/** Drops unreadable optional values rather than the whole flight. */
function salvage(fields: FlightFields): FlightDraft | undefined {
	const first = toDraft(fields);
	if ('draft' in first) return first.draft;
	if (required.some((name) => first.invalid.has(name))) return undefined;
	const blanks = Object.fromEntries([...first.invalid].map((name) => [name, '']));
	const second = toDraft({ ...fields, ...blanks });
	return 'draft' in second ? second.draft : undefined;
}

export function parseFr24Csv(text: string): { drafts: FlightDraft[]; skipped: number } {
	const { data, meta } = Papa.parse(text.replace(/^\uFEFF/, ''), {
		header: true,
		skipEmptyLines: 'greedy'
	});
	const headers = meta.fields ?? [];
	if (!['Date', 'From', 'To'].every((name) => headers.includes(name))) {
		throw new Error('Not a myFlightradar24 export');
	}
	const drafts = v.parse(v.array(rowSchema), data).map((row) => salvage(toFields(row)));
	const good = drafts.filter((draft) => draft !== undefined);
	return { drafts: good, skipped: drafts.length - good.length };
}
