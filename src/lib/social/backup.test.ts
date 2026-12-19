import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { exportSocial, importSocial } from './backup.ts';
import { SocialDb } from './db.ts';

const open = (): SocialDb => new SocialDb(crypto.randomUUID());

async function withFriend(): Promise<SocialDb> {
	const db = open();
	await db.profile.put({ id: 'me', name: 'A', userId: 'a', userKey: 'key' });
	await db.friends.put({
		userId: 'b'.repeat(22),
		name: 'B',
		secret: 's'.repeat(32),
		share: true,
		flights: [],
		syncedAt: 1
	});
	await db.groups.put({
		id: 'g'.repeat(16),
		secret: 'g'.repeat(32),
		hostId: 'h'.repeat(22),
		name: 'Jet set',
		period: '2026',
		members: [],
		taunts: { flights: 'Catch me' }
	});
	return db;
}

describe('social backup', () => {
	it('moves identity, friends and groups to a new device', async () => {
		const backup = await exportSocial(await withFriend());
		const device = open();
		if (backup) await importSocial(device, backup);
		expect(await exportSocial(device)).toEqual(backup);
	});

	it('leaves a device with its own identity alone', async () => {
		const backup = await exportSocial(await withFriend());
		const device = await withFriend();
		await device.friends.clear();
		if (backup) await importSocial(device, backup);
		expect(await device.friends.count()).toBe(0);
	});

	it('has nothing to export without a profile', async () => {
		expect(await exportSocial(open())).toBeUndefined();
	});
});
