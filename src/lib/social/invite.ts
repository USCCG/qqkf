import * as v from 'valibot';
import { displayName } from './protocol.ts';

export const secretSchema = v.pipe(v.string(), v.regex(/^[A-Za-z0-9_-]{16,64}$/));
export const idPattern = v.pipe(v.string(), v.regex(/^[A-Za-z0-9]{22}$/));

/** The inviter's identity and the room to meet them in. */
export const inviteSchema = v.object({
	userId: idPattern,
	name: displayName,
	secret: secretSchema
});
export type InviteCode = v.InferOutput<typeof inviteSchema>;

const toBase64Url = (bytes: Uint8Array): string =>
	btoa(String.fromCharCode(...bytes))
		.replaceAll('+', '-')
		.replaceAll('/', '_')
		.replaceAll('=', '');

export const newSecret = (): string => toBase64Url(crypto.getRandomValues(new Uint8Array(24)));

/** A record as a string that can go in a link. */
export const encodeCode = (value: object): string =>
	toBase64Url(new TextEncoder().encode(JSON.stringify(value)));

export function decodeCode<T>(schema: v.GenericSchema<unknown, T>, code: string): T | undefined {
	try {
		const binary = atob(code.replaceAll('-', '+').replaceAll('_', '/'));
		const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
		return v.parse(schema, JSON.parse(new TextDecoder().decode(bytes)));
	} catch {
		return undefined;
	}
}

export const encodeInvite = (invite: InviteCode): string => encodeCode(invite);

export const decodeInvite = (code: string): InviteCode | undefined =>
	decodeCode(inviteSchema, code);

/**
 * Reads an invite from a pasted link or bare code. The address in the link is ignored: it is
 * wherever the inviter runs the app, which may be somewhere the reader cannot reach.
 */
export function readInvite(text: string): InviteCode | undefined {
	return decodeInvite(text.trim().replace(/^.*#invite=/s, ''));
}
