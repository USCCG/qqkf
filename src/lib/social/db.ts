import { Dexie, type Table } from 'dexie';
import type { SharedFlight } from './protocol.ts';

/** This user as friends see them. `userKey` is the private key, in Trystero's export form. */
export interface Profile {
	id: 'me';
	name: string;
	userId: string;
	userKey: string;
}

export interface Friend {
	userId: string;
	name: string;
	/** Names the room the two of us meet in, and encrypts its signalling. */
	secret: string;
	/** Whether this friend receives my flights. */
	share: boolean;
	flights: SharedFlight[];
	syncedAt?: number;
}

/** An invite I made that nobody has been accepted for yet. */
export interface Invite {
	secret: string;
	createdAt: number;
}

// A separate database from the flights, so that social changes never touch the logbook's schema.
export class SocialDb extends Dexie {
	declare profile: Table<Profile, string>;
	declare friends: Table<Friend, string>;
	declare invites: Table<Invite, string>;

	constructor(name = 'quanqiukefei-social') {
		super(name);
		this.version(1).stores({ profile: 'id', friends: 'userId', invites: 'secret' });
	}
}
