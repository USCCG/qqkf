import * as v from 'valibot';
import { type FlightRecord, flightRecordSchema } from './flight.ts';

/** The portable form of a logbook. Tombstones are included so that deletions travel too. */
const backupSchema = v.object({
	app: v.literal('quanqiukefei'),
	version: v.literal(1),
	records: v.array(flightRecordSchema)
});

export function serializeBackup(records: readonly FlightRecord[]): string {
	return JSON.stringify({ app: 'quanqiukefei', version: 1, records }, null, '\t');
}

/** Throws if the text is not a valid backup; nothing is imported partially. */
export function parseBackup(text: string): FlightRecord[] {
	return v.parse(backupSchema, JSON.parse(text)).records;
}

/** The incoming records that are new, or newer than what is already there. */
export function newerRecords(
	current: readonly FlightRecord[],
	incoming: readonly FlightRecord[]
): FlightRecord[] {
	const known = new Map(current.map((record) => [record.id, record.updatedAt]));
	const winners = new Map<string, FlightRecord>();
	for (const record of incoming) {
		if (record.updatedAt > (known.get(record.id) ?? -1)) {
			winners.set(record.id, record);
			known.set(record.id, record.updatedAt);
		}
	}
	return [...winners.values()];
}
