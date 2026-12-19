import { writable } from 'svelte/store';
import { loadAirports } from '../airports.ts';
import { flights } from '../store.ts';
import { SocialDb } from './db.ts';
import { GroupSession, type JoinRequest } from './group-session.ts';
import { loadNetwork } from './network.ts';
import { shareable } from './protocol.ts';
import { type FriendRequest, SocialSession } from './session.ts';

export const socialDb = new SocialDb();
export const friendRequests = writable<FriendRequest[]>([]);
export const joinRequests = writable<JoinRequest[]>([]);

/** Makes something on first use; after a failure the next call tries again. */
function once<T>(make: () => Promise<T>): () => Promise<T> {
	let made: Promise<T> | undefined;
	return () => {
		made ??= make().catch((error: unknown) => {
			made = undefined;
			throw error;
		});
		return made;
	};
}

/** The network as this user. Needs a profile to exist. */
const transport = once(async () => {
	const profile = await socialDb.profile.get('me');
	if (!profile) throw new Error('No profile');
	const { trysteroJoin } = await import('./trystero.lazy.ts');
	return trysteroJoin(profile, loadNetwork());
});

/** The app's one friends session, connected on first use. */
export const session = once(async () => {
	const created = new SocialSession(
		socialDb,
		await transport(),
		async () => shareable(await flights.list()),
		(requests) => {
			friendRequests.set(requests);
		}
	);
	await created.refresh();
	// Friends who are connected get changes to the logbook straight away.
	flights.watch().subscribe(() => void created.refresh());
	return created;
});

/** The same for groups. */
export const groups = once(async () => {
	const created = new GroupSession(
		socialDb,
		await transport(),
		async (period) => {
			const { computeScores } = await import('../domain/compute-scores.ts');
			return computeScores(await flights.list(), await loadAirports(), period);
		},
		(requests) => {
			joinRequests.set(requests);
		}
	);
	await created.refresh();
	flights.watch().subscribe(() => void created.refresh());
	return created;
});

export async function createProfile(name: string): Promise<void> {
	const { createProfile: create } = await import('./trystero.lazy.ts');
	await socialDb.profile.put(await create(name));
}

/** Connects at app start, but only for those who use friends or groups at all. */
export async function connectIfNeeded(): Promise<void> {
	const [friends, invites] = [await socialDb.friends.count(), await socialDb.invites.count()];
	if (friends + invites > 0) await session();
	if ((await socialDb.groups.count()) > 0) await groups();
}
