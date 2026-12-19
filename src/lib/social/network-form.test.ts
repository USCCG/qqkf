import { describe, expect, it } from 'vitest';
import { fromFields, toFields } from './network-form.ts';

const empty = { relays: '', turnUrl: '', turnUser: '', turnPassword: '' };

describe('network settings form', () => {
	it('round-trips', () => {
		const fields = {
			relays: 'wss://a.example\nwss://b.example',
			turnUrl: 'turn:t.example:3478',
			turnUser: 'u',
			turnPassword: 'p'
		};
		const network = fromFields(fields);
		expect(network && toFields(network)).toEqual(fields);
	});

	it('means the defaults when empty', () => {
		expect(fromFields(empty)).toEqual({ relayUrls: [], turn: [] });
	});

	it.each([{ relays: 'https://a.example' }, { relays: 'nonsense' }, { turnUrl: 'wss://x' }])(
		'rejects %j',
		(change) => {
			expect(fromFields({ ...empty, ...change })).toBeUndefined();
		}
	);
});
