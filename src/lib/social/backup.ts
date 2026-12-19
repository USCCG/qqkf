import * as v from 'valibot';
import type { SocialDb } from './db.ts';
import { inviteSchema } from './invite.ts';
import { displayName } from './protocol.ts';

const friendSchema = v.object({ ...inviteSchema.entries, share: v.boolean() });

/** Identity and friendships. Friends' flights are left out: they arrive again from them. */
export const socialBackupSchema = v.object({
	profile: v.object({
		id: v.literal('me'),
		name: displayName,
		userId: v.string(),
		userKey: v.string()
	}),
	friends: v.array(friendSchema),
	invites: v.array(v.object({ secret: v.string(), createdAt: v.number() }))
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
	return { profile, friends, invites: await db.invites.toArray() };
}

/**
 * Only for a device without an identity of its own. Merging into an existing one would bring
 * removed friends back.
 */
export async function importSocial(db: SocialDb, backup: SocialBackup): Promise<void> {
	await db.transaction('rw', db.profile, db.friends, db.invites, async () => {
		if (await db.profile.get('me')) return;
		await db.profile.put(backup.profile);
		await db.friends.bulkPut(backup.friends.map((friend) => ({ ...friend, flights: [] })));
		await db.invites.bulkPut(backup.invites);
	});
}
