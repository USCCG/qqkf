import { describe, expect, it } from 'vitest';
import { emptyFields, toDraft } from './form.ts';

describe('toDraft', () => {
	it('leaves out empty fields', () => {
		const fields = emptyFields({ date: '2026-03-01', from: 'lhr', to: 'hnd', note: '  ' });
		expect(toDraft(fields)).toEqual({
			draft: {
				date: '2026-03-01',
				from: 'LHR',
				to: 'HND',
				visibility: 'friends',
				source: 'manual'
			}
		});
	});

	it('names every invalid or missing field', () => {
		const result = toDraft(emptyFields({ from: 'LHR', seat: 'window' }));
		expect(result).toEqual({ invalid: new Set(['date', 'to', 'seat']) });
	});
});
