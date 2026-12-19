import { parseBackup, serializeBackup } from '../domain/backup.ts';
import { flights } from '../store.ts';
import { decrypt, encrypt, isEncrypted } from './crypto.ts';

/** The whole logbook as backup text, encrypted if a passphrase is given. */
export async function createBackup(passphrase: string): Promise<string> {
	const text = serializeBackup(await flights.records());
	return passphrase === '' ? text : encrypt(text, passphrase);
}

/** Merges a backup into the logbook and returns how many records changed. */
export async function restoreBackup(text: string, passphrase: string): Promise<number> {
	const plain = isEncrypted(text) ? await decrypt(text, passphrase) : text;
	return flights.merge(parseBackup(plain));
}
