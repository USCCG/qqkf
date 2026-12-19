import * as v from 'valibot';
import { metrics, scoresSchema } from '../domain/scores.ts';
import { displayName } from './protocol.ts';

// What travels within a group. Everything received is untrusted and validated here.

export const tauntLength = 140;
export const maxMembers = 100;

/** At most one line of trash talk per metric. It is shown only while its author leads. */
export const tauntsSchema = v.object(
	v.entriesFromList(
		metrics,
		v.exactOptional(v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(tauntLength)))
	)
);
export type Taunts = v.InferOutput<typeof tauntsSchema>;

const userId = v.pipe(v.string(), v.maxLength(64));
const entries = { name: displayName, scores: scoresSchema, taunts: tauntsSchema };
export const memberSchema = v.object({ userId, ...entries });
export type Member = v.InferOutput<typeof memberSchema>;

export const groupMessageSchema = v.variant('type', [
	/** A member's totals, to the host. From someone new it is a request to join. */
	v.object({ type: v.literal('entry'), ...entries }),
	/** Everyone's totals, from the host to members. */
	v.object({
		type: v.literal('standings'),
		members: v.pipe(v.array(memberSchema), v.maxLength(maxMembers))
	})
]);
export type GroupMessage = v.InferOutput<typeof groupMessageSchema>;
