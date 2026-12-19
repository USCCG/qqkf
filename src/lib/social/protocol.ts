import * as v from 'valibot';
import { type Flight, flightSchema } from '../domain/flight.ts';

// What travels between friends. Everything received is untrusted and validated here.

/**
 * Seat, note and bookkeeping fields are never sent. Unknown fields are dropped rather than
 * rejected, so that a newer version of the app can still share with this one.
 */
export const sharedFlightSchema = v.object(
	v.pick(flightSchema, [
		'id',
		'date',
		'from',
		'to',
		'flightNumber',
		'departureTime',
		'arrivalTime',
		'airline',
		'aircraftType',
		'registration',
		'cabin'
	]).entries
);
export type SharedFlight = v.InferOutput<typeof sharedFlightSchema>;

export const displayName = v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(60));

export const messageSchema = v.variant('type', [
	/** Sent by someone who opened an invite, to ask the inviter to accept. */
	v.object({ type: v.literal('hello'), name: displayName }),
	/** Everything the sender shares, replacing whatever was received before. */
	v.object({
		type: v.literal('snapshot'),
		name: displayName,
		flights: v.pipe(v.array(sharedFlightSchema), v.maxLength(20_000))
	})
]);
export type Message = v.InferOutput<typeof messageSchema>;

export function shareable(flights: readonly Flight[]): SharedFlight[] {
	return flights
		.filter((flight) => flight.visibility === 'friends')
		.map((flight) => {
			const { seat, note, visibility, source, updatedAt, ...shared } = flight;
			return shared;
		});
}
