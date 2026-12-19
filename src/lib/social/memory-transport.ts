import type { Join, LinkEvents } from './session.ts';

export type Hub = Map<string, Map<string, LinkEvents>>;

/** An in-memory network for tests: everyone in the same room sees each other. */
export const transport =
	(hub: Hub, userId: string): Join =>
	(secret, events) => {
		const room = hub.get(secret) ?? new Map<string, LinkEvents>();
		hub.set(secret, room);
		for (const [other, theirs] of room) {
			queueMicrotask(() => {
				events.joined(other, other);
				theirs.joined(userId, userId);
			});
		}
		room.set(userId, events);
		return {
			send: (message, peerId) => {
				queueMicrotask(() => room.get(peerId)?.received(message, userId, userId));
			},
			close: () => {
				room.delete(userId);
				for (const theirs of room.values()) theirs.left(userId);
			}
		};
	};
