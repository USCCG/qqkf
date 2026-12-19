import { parseBackup, serializeBackup } from '../domain/backup.ts';
import { exportSocial, importSocial } from '../social/backup.ts';
import { socialDb } from '../social/client.ts';
import { flights } from '../store.ts';
import { decrypt, encrypt, isEncrypted } from './crypto.ts';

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
export async function restoreBackup(text: string, passphrase: string): Promise<number> {
	const sealed = isEncrypted(text);
	const { records, social } = parseBackup(sealed ? await decrypt(text, passphrase) : text);
	// An identity from an unencrypted file is not trusted: anyone could have written it.
	if (social && sealed) await importSocial(socialDb, social);
	return flights.merge(records);
}
