import * as v from 'valibot';
import { periodSchema } from '../domain/scores.ts';
import type { SocialDb } from './db.ts';
import { memberSchema, tauntsSchema } from './group-protocol.ts';
import { idPattern, inviteSchema, secretSchema } from './invite.ts';
import { displayName } from './protocol.ts';

const friendSchema = v.object({ ...inviteSchema.entries, share: v.boolean() });

const groupSchema = v.object({
	id: v.string(),
	secret: secretSchema,
	hostId: idPattern,
	name: displayName,
	period: periodSchema,
	/** For a host, this is the group. */
	members: v.array(memberSchema),
	taunts: tauntsSchema
});

/** Identity, friendships and groups. Friends' flights are left out: they arrive again from them. */
export const socialBackupSchema = v.object({
	profile: v.object({
		id: v.literal('me'),
		name: displayName,
		userId: v.string(),
		userKey: v.string()
	}),
	friends: v.array(friendSchema),
	invites: v.array(v.object({ secret: v.string(), createdAt: v.number() })),
	/** Missing from backups made before there were groups. */
	groups: v.exactOptional(v.array(groupSchema))
});
export type SocialBackup = v.InferOutput<typeof socialBackupSchema>;

export async function exportSocial(db: SocialDb): Promise<SocialBackup | undefined> {
	const profile = await db.profile.get('me');
	if (!profile) return undefined;
	const friends = (await db.friends.toArray()).map(({ userId, name, secret, share }) => ({
		userId,
		name,
		secret,
		share
	}));
	const groups = (await db.groups.toArray()).map(({ syncedAt, ...group }) => group);
	return { profile, friends, invites: await db.invites.toArray(), groups };
}

/**
 * Only for a device without an identity of its own. Merging into an existing one would bring
 * removed friends back.
 */
export async function importSocial(db: SocialDb, backup: SocialBackup): Promise<void> {
	await db.transaction('rw', [db.profile, db.friends, db.invites, db.groups], async () => {
		if (await db.profile.get('me')) return;
		await db.profile.put(backup.profile);
		await db.friends.bulkPut(backup.friends.map((friend) => ({ ...friend, flights: [] })));
		await db.invites.bulkPut(backup.invites);
		await db.groups.bulkPut(backup.groups ?? []);
	});
}
