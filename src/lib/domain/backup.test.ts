import { describe, expect, it } from 'vitest';
import { newerRecords, parseBackup, serializeBackup } from './backup.ts';
import type { FlightRecord } from './flight.ts';

const tombstone = (id: string, updatedAt: number): FlightRecord => ({
	id,
	updatedAt,
	deletedAt: updatedAt
});
const id = '00000000-0000-4000-8000-000000000000';

describe('backup', () => {
	it('round-trips', () => {
		expect(parseBackup(serializeBackup([tombstone(id, 5)])).records).toEqual([tombstone(id, 5)]);
	});

	it.each(['not json', '{}', '{"app":"quanqiukefei","version":2,"records":[]}'])(
		'rejects %s',
		(text) => {
			expect(() => parseBackup(text)).toThrow();
		}
	);

	it('keeps only new and newer records', () => {
		const current = [tombstone('a', 5), tombstone('b', 5)];
		const incoming = [tombstone('a', 4), tombstone('b', 6), tombstone('c', 1), tombstone('c', 2)];
		expect(newerRecords(current, incoming)).toEqual([tombstone('b', 6), tombstone('c', 2)]);
	});
});
