import { Dexie, type Table } from 'dexie';
import type { Period } from '../domain/scores.ts';
import type { Member, Taunts } from './group-protocol.ts';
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

export interface Group {
	/** Public name of the group on this device: the part of the secret that names the room. */
	id: string;
	secret: string;
	hostId: string;
	name: string;
	period: Period;
	/** The standings, the host included. A member has none until the host accepts them. */
	members: Member[];
	/** My own trash talk. */
	taunts: Taunts;
	syncedAt?: number;
}

// A separate database from the flights, so that social changes never touch the logbook's schema.
export class SocialDb extends Dexie {
	declare profile: Table<Profile, string>;
	declare friends: Table<Friend, string>;
	declare invites: Table<Invite, string>;
	declare groups: Table<Group, string>;

	constructor(name = 'quanqiukefei-social') {
		super(name);
		this.version(1).stores({ profile: 'id', friends: 'userId', invites: 'secret' });
		this.version(2).stores({ groups: 'id' });
	}
}
