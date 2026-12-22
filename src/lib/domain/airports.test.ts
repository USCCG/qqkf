import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseAirports, searchAirports } from './airports.ts';

const airports = parseAirports(JSON.parse(readFileSync('static/data/airports.json', 'utf8')));
const codes = (query: string): string[] => searchAirports(airports, query).map((a) => a.code);

describe('bundled airports', () => {
	it('parses and has well-known airports with time zones', () => {
		expect(airports.get('LHR')).toMatchObject({ country: 'GB', timeZone: 'Europe/London' });
		expect(airports.size).toBeGreaterThan(5000);
	});

	// Edited by LLM, model GPT-6
	it('puts an exact IATA or ICAO code first', () => {
		expect(codes('hnd')[0]).toBe('HND');
		expect(codes('zbaa')[0]).toBe('PEK');
	});

	it('finds by city, ignoring accents', () => {
		expect(codes('sao paulo')).toContain('GRU');
		expect(codes('tokyo')).toContain('NRT');
	});

	it('finds by alias, including local-language names', () => {
		expect(codes('成田')).toContain('NRT');
	});

	it('returns nothing for an empty query', () => {
		expect(codes('  ')).toEqual([]);
	});
});
