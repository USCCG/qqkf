import { parseBackup, serializeBackup } from '../domain/backup.ts';
import { exportSocial, importSocial } from '../social/backup.ts';
import { connectIfNeeded, socialDb } from '../social/client.ts';
import { flights } from '../store.ts';
import { decrypt, encrypt, isEncrypted } from './crypto.ts';
import { type BackupTarget, syncBackup } from './target.ts';

// Capture one passphrase for the entire read/merge/write, even if the field changes.
// Authored by LLM, model GPT-6
export async function syncLogbook(target: BackupTarget, passphrase: string): Promise<number> {
	if (!passphrase) throw new Error('Cloud backups require a passphrase');
	return syncBackup(
		target,
		// Authored by LLM, model GPT-6
		(text) => restoreBackup(text, passphrase),
		// Authored by LLM, model GPT-6
		() => createBackup(passphrase)
	);
}

/**
 * The whole logbook as backup text. With a passphrase it is encrypted and also carries the
 * identity and friends.
 */
export async function createBackup(passphrase: string): Promise<string> {
	const records = await flights.records();
	if (passphrase === '') return serializeBackup(records);
	return encrypt(serializeBackup(records, await exportSocial(socialDb)), passphrase);
}

/** Merges a backup into the logbook and returns how many records changed. */
// Edited by LLM, model GPT-6
export async function restoreBackup(text: string, passphrase: string): Promise<number> {
	const sealed = isEncrypted(text);
	const { records, social } = parseBackup(sealed ? await decrypt(text, passphrase) : text);
	// An identity from an unencrypted file is not trusted: anyone could have written it.
	if (social && sealed) await importSocial(socialDb, social);
	const count = await flights.merge(records);
	// A new device has already run the startup check, before it had any rooms to join.
	// Wait for the flights so the first snapshot includes the restored logbook.
	if (social && sealed) {
		// Authored by LLM, model GPT-6
		void connectIfNeeded().catch(() => undefined);
	}
	return count;
}
