import 'fake-indexeddb/auto';
import { describe, expect, it, vi } from 'vitest';
import type { Scores } from '../domain/scores.ts';
import { SocialDb } from './db.ts';
import { GroupSession, type JoinRequest } from './group-session.ts';
import { type Hub, transport } from './memory-transport.ts';

const scores = (flights: number): Scores => ({
	flights,
	distanceKm: 0,
	minutes: 0,
	airports: 0,
	countries: 0,
	airlines: 0
});

interface Person {
	db: SocialDb;
	session: GroupSession;
	requests: JoinRequest[];
}

async function person(hub: Hub, userId: string, flights: number): Promise<Person> {
	const db = new SocialDb(crypto.randomUUID());
	await db.profile.put({ id: 'me', name: userId, userId, userKey: '' });
	const requests: JoinRequest[] = [];
	const session = new GroupSession(
		db,
		transport(hub, userId),
		() => Promise.resolve(scores(flights)),
		(pending) => requests.splice(0, Infinity, ...pending)
	);
	return { db, session, requests };
}

const board = async (who: Person, id: string): Promise<[string, number][]> =>
	((await who.db.groups.get(id))?.members ?? []).map((m) => [m.name, m.scores.flights]);

const request = (host: Person): Promise<JoinRequest> =>
	vi.waitFor(() => {
		const [first] = host.requests;
		if (!first) throw new Error('no request yet');
		return first;
	});

async function group(): Promise<{ hub: Hub; host: Person; guest: Person; id: string }> {
	const hub: Hub = new Map();
	const host = await person(hub, 'host', 3);
	const guest = await person(hub, 'guest', 5);
	const id = await host.session.create('Jet set', '2026');
	const secret = (await host.db.groups.get(id))?.secret ?? '';
	await guest.session.joinGroup({ hostId: 'host', group: 'Jet set', period: '2026', secret });
	return { hub, host, guest, id };
}

describe('GroupSession', () => {
	it('gives members the standings once the host accepts them', async () => {
		const { host, guest, id } = await group();
		const pending = await request(host);
		expect(await board(guest, id)).toEqual([]);
		await host.session.accept(pending);
		const expected = [
			['host', 3],
			['guest', 5]
		];
		await vi.waitFor(async () => {
			expect(await board(guest, id)).toEqual(expected);
		});
		expect(await board(host, id)).toEqual(expected);
	});

	it('drops a removed member, and a group that is left', async () => {
		const { host, guest, id } = await group();
		await host.session.accept(await request(host));
		await host.session.removeMember(id, 'guest');
		expect(await board(host, id)).toEqual([['host', 3]]);
		await guest.session.leave(id);
		expect(await guest.db.groups.count()).toBe(0);
	});

	it('passes trash talk to the others, and takes it back', async () => {
		const { host, guest, id } = await group();
		await host.session.accept(await request(host));
		await vi.waitFor(async () => {
			expect(await board(guest, id)).toHaveLength(2);
		});
		const heard = (taunts: object): Promise<void> =>
			vi.waitFor(async () => {
				expect((await host.db.groups.get(id))?.members[1]?.taunts).toEqual(taunts);
			});
		await guest.session.setTaunt(id, 'flights', ' Eat my contrails ');
		await heard({ flights: 'Eat my contrails' });
		await guest.session.setTaunt(id, 'flights', '');
		await heard({});
	});

	it('takes standings only from the host', async () => {
		const { hub, host, guest, id } = await group();
		await host.session.accept(await request(host));
		await vi.waitFor(async () => {
			expect(await board(guest, id)).toHaveLength(2);
		});
		const secret = (await host.db.groups.get(id))?.secret ?? '';
		const eve = transport(hub, 'eve')(secret, {
			joined: () => undefined,
			left: () => undefined,
			received: () => undefined
		});
		eve.send({ type: 'standings', members: [] }, 'guest');
		await guest.session.refresh();
		expect(await board(guest, id)).toHaveLength(2);
	});
});
