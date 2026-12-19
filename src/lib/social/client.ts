import { writable } from 'svelte/store';
import { flights } from '../store.ts';
import { SocialDb } from './db.ts';
import { loadNetwork } from './network.ts';
import { shareable } from './protocol.ts';
import { type FriendRequest, SocialSession } from './session.ts';

export const socialDb = new SocialDb();
export const friendRequests = writable<FriendRequest[]>([]);

let starting: Promise<SocialSession> | undefined;

/** The app's one session, connected on first use. Needs a profile to exist. */
export function session(): Promise<SocialSession> {
	starting ??= start().catch((error: unknown) => {
		starting = undefined;
		throw error;
	});
	return starting;
}

async function start(): Promise<SocialSession> {
	const profile = await socialDb.profile.get('me');
	if (!profile) throw new Error('No profile');
	const { trysteroJoin } = await import('./trystero.lazy.ts');
	const created = new SocialSession(
		socialDb,
		await trysteroJoin(profile, loadNetwork()),
		async () => shareable(await flights.list()),
		(requests) => {
			friendRequests.set(requests);
		}
	);
	await created.refresh();
	// Friends who are connected get changes to the logbook straight away.
	flights.watch().subscribe(() => void created.refresh());
	return created;
}

export async function createProfile(name: string): Promise<void> {
	const { createProfile: create } = await import('./trystero.lazy.ts');
	await socialDb.profile.put(await create(name));
}

/** Connects at app start, but only for those who use friends at all. */
export async function connectIfNeeded(): Promise<void> {
	const [friends, invites] = [await socialDb.friends.count(), await socialDb.invites.count()];
	if (friends + invites > 0) await session();
}
