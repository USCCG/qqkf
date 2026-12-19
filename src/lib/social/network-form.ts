import { type Network, networkSchema } from './network.ts';
import * as v from 'valibot';

/** The settings as typed: one relay URL per line, and at most one TURN server. */
export interface NetworkFields {
	relays: string;
	turnUrl: string;
	turnUser: string;
	turnPassword: string;
}

export function toFields({ relayUrls, turn }: Network): NetworkFields {
	const [first] = turn;
	return {
		relays: relayUrls.join('\n'),
		turnUrl: first?.urls ?? '',
		turnUser: first?.username ?? '',
		turnPassword: first?.credential ?? ''
	};
}

/** Undefined if something is not a relay or TURN address. */
export function fromFields(fields: NetworkFields): Network | undefined {
	const urls = fields.turnUrl.trim();
	if (urls && !/^turns?:/.test(urls)) return undefined;
	const result = v.safeParse(networkSchema, {
		relayUrls: fields.relays.split(/\s+/).filter(Boolean),
		turn: urls ? [{ urls, username: fields.turnUser, credential: fields.turnPassword }] : []
	});
	return result.success ? result.output : undefined;
}
