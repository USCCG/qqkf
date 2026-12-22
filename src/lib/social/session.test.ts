import 'fake-indexeddb/auto';
import { describe, expect, it, vi } from 'vitest';
import { SocialDb } from './db.ts';
import { type Hub, transport } from './memory-transport.ts';
import type { SharedFlight } from './protocol.ts';
import { type FriendRequest, SocialSession } from './session.ts';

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
	// Authored by LLM, model GPT-6
	it('sends only a name while waiting for the inviter to accept', async () => {
		const hub: Hub = new Map();
		const bob = await person(hub, 'bob', [flight]);
		const received = vi.fn();
		transport(hub, 'alice')('room', { joined: vi.fn(), left: vi.fn(), received });
		await bob.session.addFromInvite({ userId: 'alice', name: 'Alice', secret: 'room' }, true);
		await bob.session.refresh();
		expect(received).toHaveBeenCalledWith({ type: 'hello', name: 'bob' }, 'bob', 'bob');
		expect(received).not.toHaveBeenCalledWith(
			expect.objectContaining({ type: 'snapshot' }),
			'bob',
			'bob'
		);
	});

	// Authored by LLM, model GPT-6
	it('consumes an invite once even when two requests arrive together', async () => {
		const hub: Hub = new Map();
		const alice = await person(hub, 'alice');
		const secret = await alice.session.createInvite();
		for (const name of ['bob', 'carol']) {
			const guest = await person(hub, name);
			await guest.session.addFromInvite({ userId: 'alice', name: 'Alice', secret }, false);
		}
		// Authored by LLM, model GPT-6
		await vi.waitFor(() => {
			expect(alice.requests).toHaveLength(2);
		});
		const [first, second] = alice.requests;
		if (!first || !second) throw new Error('missing requests');
		await alice.session.accept(first, true);
		await alice.session.accept(second, true);
		expect(await alice.db.friends.count()).toBe(1);
		expect(alice.requests).toEqual([]);
	});

	// Edited by LLM, model GPT-6
	it('keeps the accepted friendship when the same link is opened again', async () => {
		const { alice, bob, secret } = await befriend(true);
		await synced(bob.db, 'alice', ['HND']);
		await synced(alice.db, 'bob', ['SIN']);
		expect(await alice.db.invites.count()).toBe(0);
		alice.session.close();
		await bob.session.addFromInvite({ userId: 'alice', name: 'alice', secret }, false);
		expect(await bob.db.friends.get('alice')).toMatchObject({ share: true, flights: [flight] });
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
