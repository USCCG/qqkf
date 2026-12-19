import * as v from 'valibot';

// Every record that enters the app (form, file, boarding pass, peer) goes through these
// schemas, so they bound lengths as well as shapes.

const upper = v.pipe(v.string(), v.trim(), v.toUpperCase());
const text = v.pipe(v.string(), v.trim(), v.minLength(1));
const shortText = v.pipe(text, v.maxLength(80));
/** A calendar date that exists, so that 2026-02-30 is rejected. */
const date = v.pipe(
	v.string(),
	v.isoDate(),
	v.check((value) => new Date(`${value}T00:00:00Z`).toISOString().startsWith(value))
);
const timestamp = v.pipe(v.number(), v.safeInteger(), v.minValue(0));

export const airportCode = v.pipe(upper, v.regex(/^[A-Z]{3}$/));
export const cabins = ['economy', 'premium', 'business', 'first'] as const;
export const sources = ['manual', 'boarding-pass', 'csv'] as const;

const draftEntries = {
	/** Local date at the departure airport. */
	date,
	from: airportCode,
	to: airportCode,
	flightNumber: v.exactOptional(v.pipe(upper, v.regex(/^[A-Z0-9]{2,3} ?\d{1,4}[A-Z]?$/))),
	/** Local times at the respective airport; typed by the user. */
	departureTime: v.exactOptional(v.pipe(v.string(), v.isoTime())),
	arrivalTime: v.exactOptional(v.pipe(v.string(), v.isoTime())),
	airline: v.exactOptional(shortText),
	aircraftType: v.exactOptional(shortText),
	registration: v.exactOptional(v.pipe(upper, v.regex(/^[A-Z0-9-]{2,12}$/))),
	seat: v.exactOptional(v.pipe(upper, v.regex(/^\d{1,3}[A-Z]$/))),
	cabin: v.exactOptional(v.picklist(cabins)),
	note: v.exactOptional(v.pipe(text, v.maxLength(2000))),
	visibility: v.picklist(['friends', 'private']),
	source: v.picklist(sources)
};

const identityEntries = {
	id: v.pipe(v.string(), v.uuid()),
	updatedAt: timestamp
};

export const flightDraftSchema = v.strictObject(draftEntries);
export const flightSchema = v.strictObject({ ...identityEntries, ...draftEntries });
/** What remains of a deleted flight: enough to propagate the deletion, and no data. */
export const tombstoneSchema = v.strictObject({ ...identityEntries, deletedAt: timestamp });
export const flightRecordSchema = v.union([flightSchema, tombstoneSchema]);

export type FlightDraft = v.InferOutput<typeof flightDraftSchema>;
export type Flight = v.InferOutput<typeof flightSchema>;
export type Tombstone = v.InferOutput<typeof tombstoneSchema>;
export type FlightRecord = v.InferOutput<typeof flightRecordSchema>;
export type Cabin = (typeof cabins)[number];

export function isFlight(record: FlightRecord): record is Flight {
	return !('deletedAt' in record);
}
