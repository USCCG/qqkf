import 'fake-indexeddb/auto';
import { describe, expect, it, vi } from 'vitest';
import { SocialDb } from './db.ts';
import type { SharedFlight } from './protocol.ts';
import { type FriendRequest, type Join, type LinkEvents, SocialSession } from './session.ts';

type Hub = Map<string, Map<string, LinkEvents>>;

/** An in-memory network: everyone in the same room sees each other. */
const transport =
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

const flight: SharedFlight = {
	id: '00000000-0000-4000-8000-000000000000',
	date: '2026-03-01',
	from: 'LHR',
	to: 'HND'
};

interface Person {
	db: SocialDb;
	session: SocialSession;
	requests: FriendRequest[];
}

async function person(hub: Hub, userId: string, flights: SharedFlight[] = []): Promise<Person> {
	const db = new SocialDb(crypto.randomUUID());
	await db.profile.put({ id: 'me', name: userId, userId, userKey: '' });
	const requests: FriendRequest[] = [];
	const session = new SocialSession(
		db,
		transport(hub, userId),
		() => Promise.resolve(flights),
		(pending) => requests.splice(0, Infinity, ...pending)
	);
	return { db, session, requests };
}

interface Pair {
	hub: Hub;
	alice: Person;
	bob: Person;
	secret: string;
}

async function befriend(aliceShares: boolean): Promise<Pair> {
	const hub: Hub = new Map();
	const alice = await person(hub, 'alice', [flight]);
	const bob = await person(hub, 'bob', [{ ...flight, to: 'SIN' }]);
	const secret = await alice.session.createInvite();
	await bob.session.addFromInvite({ userId: 'alice', name: 'alice', secret }, true);
	const request = await vi.waitFor(() => {
		const [first] = alice.requests;
		if (!first) throw new Error('no request yet');
		return first;
	});
	await alice.session.accept(request, aliceShares);
	return { hub, alice, bob, secret };
}

const synced = (db: SocialDb, userId: string, to: string[]): Promise<void> =>
	vi.waitFor(async () => {
		expect((await db.friends.get(userId))?.flights.map((f) => f.to)).toEqual(to);
	});

describe('SocialSession', () => {
	it('exchanges flights once an invite is accepted by both sides', async () => {
		const { alice, bob } = await befriend(true);
		await synced(bob.db, 'alice', ['HND']);
		await synced(alice.db, 'bob', ['SIN']);
		expect(await alice.db.invites.count()).toBe(0);
	});

	it('sends nothing to a friend it does not share with, and clears on opting out', async () => {
		const { alice, bob } = await befriend(false);
		await synced(alice.db, 'bob', ['SIN']);
		await synced(bob.db, 'alice', []);
		await alice.session.setShare('bob', true);
		await synced(bob.db, 'alice', ['HND']);
		await alice.session.setShare('bob', false);
		await synced(bob.db, 'alice', []);
	});

	it('ignores a stranger who knows the room secret', async () => {
		const { hub, alice, bob, secret } = await befriend(true);
		await synced(alice.db, 'bob', ['SIN']);
		const sent: unknown[] = [];
		const eve = transport(hub, 'eve')(secret, {
			joined: () => undefined,
			left: () => undefined,
			received: (data) => sent.push(data)
		});
		eve.send({ type: 'snapshot', name: 'eve', flights: [] }, 'alice');
		await alice.session.refresh();
		await synced(alice.db, 'bob', ['SIN']);
		expect(sent).toEqual([]);
		expect(alice.requests).toEqual([]);
		bob.session.close();
	});
});
