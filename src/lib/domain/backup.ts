import * as v from 'valibot';
import { type SocialBackup, socialBackupSchema } from '../social/backup.ts';
import { type FlightRecord, flightRecordSchema } from './flight.ts';

/** The portable form of a logbook. Tombstones are included so that deletions travel too. */
const backupSchema = v.object({
	app: v.literal('quanqiukefei'),
	version: v.literal(1),
	records: v.array(flightRecordSchema),
	/** Holds private keys, so it is only ever written into encrypted backups. */
	social: v.exactOptional(socialBackupSchema)
});

export function serializeBackup(records: readonly FlightRecord[], social?: SocialBackup): string {
	return JSON.stringify({ app: 'quanqiukefei', version: 1, records, social }, null, '\t');
}

export type Backup = v.InferOutput<typeof backupSchema>;

/** Throws if the text is not a valid backup; nothing is imported partially. */
export function parseBackup(text: string): Backup {
	return v.parse(backupSchema, JSON.parse(text));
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
