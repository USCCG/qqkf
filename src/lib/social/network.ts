import * as v from 'valibot';

/** How to find friends. Empty lists mean the library's public defaults. */
export const networkSchema = v.object({
	relayUrls: v.array(v.pipe(v.string(), v.url(), v.regex(/^wss?:\/\//))),
	turn: v.array(v.object({ urls: v.string(), username: v.string(), credential: v.string() }))
});
export type Network = v.InferOutput<typeof networkSchema>;

/**
 * Public relays that each carried a pairing in every one of four tries (December 2026), from
 * different operators. They are run by volunteers, so this can change at any time.
 */
export const recommendedRelays = [
	'wss://nos.lol',
	'wss://relay.primal.net',
	'wss://relay.ditto.pub',
	'wss://offchain.pub',
	'wss://nostr.mom'
] as const;

const key = 'network';

export function loadNetwork(): Network {
	try {
		return v.parse(networkSchema, JSON.parse(localStorage.getItem(key) ?? ''));
	} catch {
		return { relayUrls: [], turn: [] };
	}
}

export function saveNetwork(network: Network): void {
	localStorage.setItem(key, JSON.stringify(v.parse(networkSchema, network)));
}
