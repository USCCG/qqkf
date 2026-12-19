// WebRTC and signalling are large, so only load this module with `await import()`.
import {
	createUserIdentity,
	exportUserIdentity,
	importUserIdentity,
	joinRoom,
	type JsonValue
} from 'trystero';
import type { Profile } from './db.ts';
import type { Network } from './network.ts';
import type { Join } from './session.ts';

export async function createProfile(name: string): Promise<Profile> {
	const identity = await createUserIdentity();
	return { id: 'me', name, userId: identity.userId, userKey: exportUserIdentity(identity) };
}

/**
 * Rooms on the real network. Peers prove their user id during the handshake, signed over the
 * connection itself; relays only see encrypted connection offers.
 */
export async function trysteroJoin(profile: Profile, network: Network): Promise<Join> {
	const identity = await importUserIdentity(profile.userKey);
	return (secret, events) => {
		const room = joinRoom(
			{
				appId: 'quanqiukefei',
				identity,
				// Half the secret names the room, the other half encrypts.
				password: secret.slice(16),
				maxReceiveBytes: 8_000_000,
				...(network.relayUrls.length > 0 ? { relayConfig: { urls: network.relayUrls } } : {}),
				...(network.turn.length > 0 ? { turnConfig: network.turn } : {})
			},
			secret.slice(0, 16)
		);
		const action = room.makeAction<JsonValue>('message');
		room.onPeerJoin(({ peerId, userId }) => {
			events.joined(peerId, userId);
		});
		room.onPeerLeave(({ peerId }) => {
			events.left(peerId);
		});
		action.onMessage((data, { peerId, userId }) => {
			events.received(data, peerId, userId);
		});
		return {
			send: (message, peerId) => {
				// A peer that has just left is not an error.
				void action.send(message, { target: peerId }).catch(() => undefined);
			},
			close: () => void room.leave()
		};
	};
}
