import { describe, expect, it } from 'vitest';
import { decodeInvite, encodeInvite, newSecret, readInvite } from './invite.ts';

describe('invite codes', () => {
	const invite = { userId: 'a'.repeat(22), name: '小林', secret: newSecret() };

	it('round-trips, including non-Latin names', () => {
		expect(decodeInvite(encodeInvite(invite))).toEqual(invite);
	});

	it.each(['', '!!!', btoa('{"userId":"x"}')])('rejects %j', (code) => {
		expect(decodeInvite(code)).toBeUndefined();
	});

	it('reads a link from any host, or the bare code', () => {
		const code = encodeInvite(invite);
		for (const text of [code, ` http://localhost:5176/friends#invite=${code}\n`]) {
			expect(readInvite(text)).toEqual(invite);
		}
		expect(readInvite('http://localhost:5176/friends')).toBeUndefined();
	});

	it('makes a new secret each time', () => {
		expect(newSecret()).not.toBe(newSecret());
	});
});
