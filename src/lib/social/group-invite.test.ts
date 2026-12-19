import { describe, expect, it } from 'vitest';
import { encodeGroupInvite, type GroupInvite, readGroupInvite } from './group-invite.ts';
import { newSecret, readInvite } from './invite.ts';

const invite: GroupInvite = {
	hostId: 'abcdefghij0123456789AB',
	group: 'Jet set ✈',
	period: '2027',
	secret: newSecret()
};

describe('group invite', () => {
	it('survives a link or a bare code', () => {
		const code = encodeGroupInvite(invite);
		expect(readGroupInvite(`http://localhost:5176/friends#group=${code}`)).toEqual(invite);
		expect(readGroupInvite(code)).toEqual(invite);
	});

	it('is not mistaken for a friend invite', () => {
		expect(readInvite(encodeGroupInvite(invite))).toBeUndefined();
	});
});
