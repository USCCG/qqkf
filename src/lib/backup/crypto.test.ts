import { describe, expect, it } from 'vitest';
import { decrypt, encrypt, isEncrypted } from './crypto.ts';

describe('backup encryption', () => {
	// Long enough to need more than one chunk in base64 encoding.
	const text = '航班 '.repeat(30_000);

	it('round-trips without leaving the text readable', async () => {
		const sealed = await encrypt(text, 'correct horse');
		expect(isEncrypted(sealed)).toBe(true);
		expect(sealed).not.toContain('航班');
		expect(await decrypt(sealed, 'correct horse')).toBe(text);
	});

	it('rejects a wrong passphrase', async () => {
		await expect(decrypt(await encrypt('x', 'right'), 'wrong')).rejects.toThrow();
	});

	it('does not mistake a plain backup for an encrypted one', () => {
		expect(isEncrypted('{"app":"quanqiukefei","version":1,"records":[]}')).toBe(false);
		expect(isEncrypted('nonsense')).toBe(false);
	});
});
