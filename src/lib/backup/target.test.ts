import { describe, expect, it, vi } from 'vitest';
import { syncBackup } from './target.ts';

describe('syncBackup', () => {
	const create = (): Promise<string> => Promise.resolve('new');

	it('restores before it writes', async () => {
		const write = vi.fn(() => Promise.resolve());
		const restore = vi.fn(() => Promise.resolve(2));
		const target = { read: () => Promise.resolve('old'), write };
		expect(await syncBackup(target, restore, create)).toBe(2);
		expect(restore).toHaveBeenCalledWith('old');
		expect(write).toHaveBeenCalledWith('new');
	});

	it('writes nothing over a backup it cannot read', async () => {
		const write = vi.fn(() => Promise.resolve());
		const target = { read: () => Promise.resolve('old'), write };
		const restore = (): Promise<number> => Promise.reject(new Error('wrong passphrase'));
		await expect(syncBackup(target, restore, create)).rejects.toThrow();
		expect(write).not.toHaveBeenCalled();
	});
});
