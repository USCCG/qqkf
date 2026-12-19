import * as v from 'valibot';
import type { Period, Scores } from '../domain/scores.ts';
import type { Group, SocialDb } from './db.ts';
import type { GroupInvite } from './group-invite.ts';
import { groupMessageSchema, maxMembers, type Member, type Taunts } from './group-protocol.ts';
import { newSecret } from './invite.ts';
import type { Join, Link } from './session.ts';

/** Someone who opened the invite to a group I host. */
export interface JoinRequest extends Member {
	groupId: string;
}

interface Room {
	link: Link;
	peers: Map<string, string>;
}

/** Keeps a room open for every group, as its host or as a member. */
export class GroupSession {
	readonly #rooms = new Map<string, Room>();
	readonly #requests = new Map<string, JoinRequest>();
	#queue: Promise<unknown> = Promise.resolve();

	constructor(
		private readonly db: SocialDb,
		private readonly join: Join,
		private readonly myScores: (period: Period) => Promise<Scores>,
		private readonly onRequests: (requests: JoinRequest[]) => void = () => undefined
	) {}

	/** Starts a group with me as its host, and returns its id. */
	async create(name: string, period: Period): Promise<string> {
		const me = await this.#me();
		const secret = newSecret();
		const id = secret.slice(0, 16);
		const group = { id, secret, hostId: me.userId, name, period, members: [], taunts: {} };
		await this.db.groups.put(group);
		await this.refresh();
		return id;
	}

	async joinGroup({ hostId, group, period, secret }: GroupInvite): Promise<string> {
		const id = secret.slice(0, 16);
		// Opening the invite again must not forget the standings or my trash talk.
		if (await this.db.groups.get(id)) return id;
		const joined = { id, secret, hostId, name: group, period, members: [], taunts: {} };
		await this.db.groups.put(joined);
		await this.refresh();
		return id;
	}

	async accept({ groupId, ...member }: JoinRequest): Promise<void> {
		await this.#serially(async () => {
			const group = await this.db.groups.get(groupId);
			if (!group || group.members.length >= maxMembers) return;
			const others = group.members.filter((other) => other.userId !== member.userId);
			await this.db.groups.update(groupId, { members: [...others, member] });
		});
		this.decline({ groupId, ...member });
		await this.refresh();
	}

	decline(request: JoinRequest): void {
		this.#requests.delete(`${request.groupId} ${request.userId}`);
		this.onRequests([...this.#requests.values()]);
	}

	async removeMember(groupId: string, userId: string): Promise<void> {
		await this.#serially(async () => {
			const group = await this.db.groups.get(groupId);
			const members = group?.members.filter((member) => member.userId !== userId);
			if (members) await this.db.groups.update(groupId, { members });
		});
		await this.refresh();
	}

	/** Forgets a group on this device. */
	async leave(groupId: string): Promise<void> {
		await this.db.groups.delete(groupId);
		await this.refresh();
	}

	/** Matches the open rooms to the database, then brings connected peers up to date. */
	refresh(): Promise<void> {
		return this.#serially(async () => {
			const groups = await this.db.groups.toArray();
			for (const [id, room] of this.#rooms) {
				if (groups.some((group) => group.id === id)) continue;
				room.link.close();
				this.#rooms.delete(id);
			}
			for (const group of groups) {
				if (!this.#rooms.has(group.id)) this.#open(group);
				await this.#update(group.id);
			}
		});
	}

	close(): void {
		for (const room of this.#rooms.values()) room.link.close();
		this.#rooms.clear();
	}

	#serially<T>(task: () => Promise<T>): Promise<T> {
		const result = this.#queue.then(task);
		this.#queue = result.catch(() => undefined);
		return result;
	}

	async #me(): Promise<{ userId: string; name: string }> {
		const me = await this.db.profile.get('me');
		if (!me) throw new Error('No profile');
		return me;
	}

	#open({ id, secret }: Group): void {
		const peers = new Map<string, string>();
		const link = this.join(secret, {
			joined: (peerId, userId) => {
				peers.set(peerId, userId);
				void this.#serially(() => this.#update(id));
			},
			left: (peerId) => peers.delete(peerId),
			received: (data, _peerId, userId) => {
				void this.#serially(() => this.#receive(id, data, userId));
			}
		});
		this.#rooms.set(id, { link, peers });
	}

	/** The host publishes the standings to members; a member sends the host their entry. */
	async #update(groupId: string): Promise<void> {
		const group = await this.db.groups.get(groupId);
		const room = this.#rooms.get(groupId);
		if (!group || !room) return;
		const { userId, name } = await this.#me();
		const scores = await this.myScores(group.period);
		const entry = { name, scores, taunts: group.taunts };
		if (group.hostId !== userId) {
			for (const [peerId, peer] of room.peers) {
				if (peer === group.hostId) room.link.send({ type: 'entry', ...entry }, peerId);
			}
			return;
		}
		const others = group.members.filter((member) => member.userId !== userId);
		const members = [{ userId, ...entry }, ...others];
		await this.db.groups.update(groupId, { members });
		for (const [peerId, peer] of room.peers) {
			if (others.some((member) => member.userId === peer)) {
				room.link.send({ type: 'standings', members }, peerId);
			}
		}
	}

	async #receive(groupId: string, data: unknown, userId: string): Promise<void> {
		const parsed = v.safeParse(groupMessageSchema, data);
		const group = await this.db.groups.get(groupId);
		if (!parsed.success || !group) return;
		const message = parsed.output;
		const { userId: mine } = await this.#me();
		if (message.type === 'standings') {
			if (userId !== group.hostId) return;
			const { members } = message;
			await this.db.groups.update(groupId, { members, syncedAt: Date.now() });
		} else if (group.hostId === mine) {
			const { name, scores, taunts } = message;
			const entry = { userId, name, scores, taunts };
			if (group.members.some((member) => member.userId === userId)) {
				const members = group.members.map((m) => (m.userId === userId ? entry : m));
				await this.db.groups.update(groupId, { members });
				await this.#update(groupId);
			} else {
				this.#requests.set(`${groupId} ${userId}`, { groupId, ...entry });
				this.onRequests([...this.#requests.values()]);
			}
		}
	}

	/** Sets or, with an empty text, withdraws my trash talk about a metric. */
	async setTaunt(groupId: string, metric: keyof Taunts, text: string): Promise<void> {
		await this.#serially(async () => {
			const group = await this.db.groups.get(groupId);
			if (!group) return;
			const { [metric]: _replaced, ...others } = group.taunts;
			const trimmed = text.trim();
			const taunts = trimmed ? { ...others, [metric]: trimmed } : others;
			// My own row changes at once, also while the host is away.
			const { userId } = await this.#me();
			const members = group.members.map((m) => (m.userId === userId ? { ...m, taunts } : m));
			await this.db.groups.update(groupId, { taunts, members });
		});
		await this.refresh();
	}
}
