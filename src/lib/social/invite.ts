import * as v from 'valibot';
import { displayName } from './protocol.ts';

const key = v.pipe(v.string(), v.regex(/^[A-Za-z0-9_-]{16,64}$/));

/** The inviter's identity and the room to meet them in. */
export const inviteSchema = v.object({
	userId: v.pipe(v.string(), v.regex(/^[A-Za-z0-9]{22}$/)),
	name: displayName,
	secret: key
});
export type InviteCode = v.InferOutput<typeof inviteSchema>;

const toBase64Url = (bytes: Uint8Array): string =>
	btoa(String.fromCharCode(...bytes))
		.replaceAll('+', '-')
		.replaceAll('/', '_')
		.replaceAll('=', '');

export const newSecret = (): string => toBase64Url(crypto.getRandomValues(new Uint8Array(24)));

export const encodeInvite = (invite: InviteCode): string =>
	toBase64Url(new TextEncoder().encode(JSON.stringify(invite)));

export function decodeInvite(code: string): InviteCode | undefined {
	try {
		const binary = atob(code.replaceAll('-', '+').replaceAll('_', '/'));
		const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
		return v.parse(inviteSchema, JSON.parse(new TextDecoder().decode(bytes)));
	} catch {
		return undefined;
	}
}

/**
 * Reads an invite from a pasted link or bare code. The address in the link is ignored: it is
 * wherever the inviter runs the app, which may be somewhere the reader cannot reach.
 */
export function readInvite(text: string): InviteCode | undefined {
	return decodeInvite(text.trim().replace(/^.*#invite=/s, ''));
}
