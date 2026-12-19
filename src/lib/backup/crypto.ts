import * as v from 'valibot';

// Passphrase encryption with the browser's own primitives: PBKDF2-SHA-256 and AES-256-GCM.

const iterations = 600_000;

const envelopeSchema = v.object({
	app: v.literal('quanqiukefei'),
	encrypted: v.literal(1),
	salt: v.string(),
	iv: v.string(),
	data: v.string()
});

function toBase64(bytes: Uint8Array): string {
	let binary = '';
	// In pieces: a long argument list would overflow the stack.
	for (let at = 0; at < bytes.length; at += 0x8000) {
		binary += String.fromCharCode(...bytes.subarray(at, at + 0x8000));
	}
	return btoa(binary);
}

const fromBase64 = (text: string): Uint8Array<ArrayBuffer> =>
	Uint8Array.from(atob(text), (char) => char.charCodeAt(0));

async function deriveKey(passphrase: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
	const material = await crypto.subtle.importKey(
		'raw',
		new TextEncoder().encode(passphrase),
		'PBKDF2',
		false,
		['deriveKey']
	);
	return crypto.subtle.deriveKey(
		{ name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
		material,
		{ name: 'AES-GCM', length: 256 },
		false,
		['encrypt', 'decrypt']
	);
}

export async function encrypt(text: string, passphrase: string): Promise<string> {
	const salt = crypto.getRandomValues(new Uint8Array(16));
	const iv = crypto.getRandomValues(new Uint8Array(12));
	const key = await deriveKey(passphrase, salt);
	const plain = new TextEncoder().encode(text);
	const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain));
	return JSON.stringify({
		app: 'quanqiukefei',
		encrypted: 1,
		salt: toBase64(salt),
		iv: toBase64(iv),
		data: toBase64(data)
	});
}

export function isEncrypted(text: string): boolean {
	try {
		return v.is(envelopeSchema, JSON.parse(text));
	} catch {
		return false;
	}
}

/** Throws if the passphrase is wrong or the data was altered. */
export async function decrypt(text: string, passphrase: string): Promise<string> {
	const { salt, iv, data } = v.parse(envelopeSchema, JSON.parse(text));
	const key = await deriveKey(passphrase, fromBase64(salt));
	const plain = await crypto.subtle.decrypt(
		{ name: 'AES-GCM', iv: fromBase64(iv) },
		key,
		fromBase64(data)
	);
	return new TextDecoder().decode(plain);
}
