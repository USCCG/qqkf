import * as v from 'valibot';
import type { Friend, SocialDb } from './db.ts';
import type { GroupMessage } from './group-protocol.ts';
import { type InviteCode, newSecret } from './invite.ts';
import { type Message, messageSchema, type SharedFlight } from './protocol.ts';

/** A room being listened in. */
export interface Link {
	send(message: Message | GroupMessage, peerId: string): void;
	close(): void;
}

/** `userId` must be one the transport has verified, not one a peer merely claims. */
export interface LinkEvents {
	joined(peerId: string, userId: string): void;
	left(peerId: string): void;
	received(data: unknown, peerId: string, userId: string): void;
}

export type Join = (secret: string, events: LinkEvents) => Link;

/** Someone who opened one of my invites and is waiting to be accepted. */
export interface FriendRequest {
	userId: string;
	name: string;
	secret: string;
}

interface Room {
	link: Link;
	peers: Map<string, string>;
}

/** Keeps a room open for every friend and open invite, and exchanges flights in them. */
export class SocialSession {
	readonly #rooms = new Map<string, Room>();
	readonly #requests = new Map<string, FriendRequest>();
	#queue: Promise<unknown> = Promise.resolve();

	constructor(
		private readonly db: SocialDb,
		private readonly join: Join,
		private readonly myFlights: () => Promise<SharedFlight[]>,
		private readonly onRequests: (requests: FriendRequest[]) => void = () => undefined
	) {}

	async createInvite(): Promise<string> {
		const secret = newSecret();
		await this.db.invites.put({ secret, createdAt: Date.now() });
		await this.refresh();
		return secret;
	}

	/** Takes up someone's invite. They still have to accept on their side. */
	// Edited by LLM, model GPT-6
	async addFromInvite(invite: InviteCode, share: boolean): Promise<void> {
		if (await this.#friendIn(invite.secret, invite.userId)) return;
		await this.db.friends.put({ ...invite, share, flights: [] });
		await this.refresh();
	}

	// Edited by LLM, model GPT-6
	async accept(request: FriendRequest, share: boolean): Promise<void> {
		// Edited by LLM, model GPT-6
		await this.db.transaction('rw', this.db.friends, this.db.invites, async () => {
			// A forwarded link may have several pending requests, even in different tabs.
			if (!(await this.db.invites.get(request.secret))) return;
			await this.db.friends.put({ ...request, share, flights: [] });
			await this.db.invites.delete(request.secret);
		});
		await this.refresh();
	}

	decline(request: FriendRequest): void {
		this.#requests.delete(request.userId);
		this.onRequests([...this.#requests.values()]);
	}

	async setShare(userId: string, share: boolean): Promise<void> {
		await this.db.friends.update(userId, { share });
		await this.refresh();
	}

	async remove(userId: string): Promise<void> {
		await this.db.friends.delete(userId);
		await this.refresh();
	}

	/** Matches the open rooms to the database, then sends my flights to connected friends. */
	// Edited by LLM, model GPT-6
	refresh(): Promise<void> {
		// Edited by LLM, model GPT-6
		return this.#serially(async () => {
			const friends = await this.db.friends.toArray();
			const invites = await this.db.invites.toArray();
			// Authored by LLM, model GPT-6
			const open = new Set(invites.map((invite) => invite.secret));
			for (const request of this.#requests.values()) {
				if (!open.has(request.secret)) this.decline(request);
			}
			const wanted = new Set([...friends, ...invites].map((entry) => entry.secret));
			for (const [secret, room] of this.#rooms) {
				if (wanted.has(secret)) continue;
				room.link.close();
				this.#rooms.delete(secret);
			}
			for (const secret of wanted) {
				if (!this.#rooms.has(secret)) this.#open(secret);
			}
			for (const friend of friends) {
				const room = this.#rooms.get(friend.secret);
				for (const [peerId, userId] of room?.peers ?? []) {
					if (userId === friend.userId) await this.#greet(friend, peerId);
				}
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

	#open(secret: string): void {
		const peers = new Map<string, string>();
		const link = this.join(secret, {
			joined: (peerId, userId) => {
				peers.set(peerId, userId);
				void this.#serially(async () => {
					const friend = await this.#friendIn(secret, userId);
					if (friend) await this.#greet(friend, peerId);
				});
			},
			left: (peerId) => peers.delete(peerId),
			received: (data, peerId, userId) => {
				void this.#serially(() => this.#receive(secret, data, peerId, userId));
			}
		});
		this.#rooms.set(secret, { link, peers });
	}

	async #friendIn(secret: string, userId: string): Promise<Friend | undefined> {
		const friend = await this.db.friends.get(userId);
		return friend?.secret === secret ? friend : undefined;
	}

	// Edited by LLM, model GPT-6
	async #receive(secret: string, data: unknown, peerId: string, userId: string): Promise<void> {
		const parsed = v.safeParse(messageSchema, data);
		if (!parsed.success) return;
		const message = parsed.output;
		const friend = await this.#friendIn(secret, userId);
		if (friend && message.type === 'snapshot') {
			const { name, flights } = message;
			await this.db.friends.update(userId, { name, flights, syncedAt: Date.now() });
			// The first reply completes the handshake. Later snapshots need no echo.
			if (friend.syncedAt === undefined) await this.#sendFlights(friend, peerId);
		} else if (friend) {
			await this.#sendFlights(friend, peerId);
		} else if (message.type === 'hello' && (await this.db.invites.get(secret))) {
			this.#requests.set(userId, { userId, name: message.name, secret });
			this.onRequests([...this.#requests.values()]);
		}
	}

	/** Until the other side responds, only introduce myself. */
	// Edited by LLM, model GPT-6
	async #greet(friend: Friend, peerId: string): Promise<void> {
		if (friend.syncedAt !== undefined) return this.#sendFlights(friend, peerId);
		const me = await this.db.profile.get('me');
		if (!me) return;
		this.#rooms.get(friend.secret)?.link.send({ type: 'hello', name: me.name }, peerId);
	}

	async #sendFlights(friend: Friend, peerId: string): Promise<void> {
		const me = await this.db.profile.get('me');
		if (!me) return;
		const flights = friend.share ? await this.myFlights() : [];
		const link = this.#rooms.get(friend.secret)?.link;
		link?.send({ type: 'snapshot', name: me.name, flights }, peerId);
	}
}
