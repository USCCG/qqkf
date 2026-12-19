/** A place that keeps one backup file. */
export interface BackupTarget {
	/** Undefined if nothing has been stored yet. */
	read(): Promise<string | undefined>;
	write(backup: string): Promise<void>;
}

export const backupFileName = 'quanqiukefei-backup.json';

/**
 * Brings another device's changes in before writing, so that neither side loses any. Fails
 * without writing if the stored backup cannot be read, for example with a wrong passphrase.
 */
export async function syncBackup(
	target: BackupTarget,
	restore: (backup: string) => Promise<number>,
	create: () => Promise<string>
): Promise<number> {
	const stored = await target.read();
	const changed = stored === undefined ? 0 : await restore(stored);
	await target.write(await create());
	return changed;
}
