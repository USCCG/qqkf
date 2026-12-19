import * as v from 'valibot';
import { periodSchema } from '../domain/scores.ts';
import { decodeCode, encodeCode, idPattern, secretSchema } from './invite.ts';
import { displayName } from './protocol.ts';

/** Who hosts the group, and the room to find them in. */
export const groupInviteSchema = v.object({
	hostId: idPattern,
	group: displayName,
	period: periodSchema,
	secret: secretSchema
});
export type GroupInvite = v.InferOutput<typeof groupInviteSchema>;

export const encodeGroupInvite = (invite: GroupInvite): string => encodeCode(invite);

/** Reads a pasted link or bare code, ignoring the address in the link. */
export function readGroupInvite(text: string): GroupInvite | undefined {
	return decodeCode(groupInviteSchema, text.trim().replace(/^.*#group=/s, ''));
}
