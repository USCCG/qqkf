import { describe, expect, it } from 'vitest';
import type { Flight } from './flight.ts';
import { splitByDate, today } from './logbook.ts';

const on = (date: string): Flight => ({
	id: date,
	updatedAt: 0,
	date,
	from: 'LHR',
	to: 'HND',
	visibility: 'friends',
	source: 'manual'
});

describe('logbook', () => {
	it('formats the local date', () => {
		expect(today(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
	});

	it('counts today as upcoming and lists the soonest first', () => {
		const list = [on('2026-03-09'), on('2026-03-02'), on('2026-03-01')];
		const { upcoming, past } = splitByDate(list, '2026-03-02');
		expect(upcoming.map((f) => f.date)).toEqual(['2026-03-02', '2026-03-09']);
		expect(past.map((f) => f.date)).toEqual(['2026-03-01']);
	});
});
