import * as v from 'valibot';

/** One row of static/data/airports.json. */
const rowSchema = v.strictTuple([
	v.string(), // IATA code
	v.string(), // name
	v.string(), // city
	v.string(), // ISO country code
	v.number(), // latitude
	v.number(), // longitude
	v.string(), // IANA time zone
	v.string(), // other names, comma separated
	v.string() // ICAO code, may be empty
]);
export const airportRowsSchema = v.array(rowSchema);

export interface Airport {
	code: string;
	name: string;
	city: string;
	country: string;
	lat: number;
	lon: number;
	timeZone: string;
	keywords: string;
	icao: string;
}

export type Airports = ReadonlyMap<string, Airport>;

export function parseAirports(data: unknown): Airports {
	return new Map(
		v
			.parse(airportRowsSchema, data)
			.map(([code, name, city, country, lat, lon, timeZone, keywords, icao]) => [
				code,
				{ code, name, city, country, lat, lon, timeZone, keywords, icao }
			])
	);
}

/** Lower case without accents, so that "sao paulo" finds "São Paulo". */
const fold = (text: string): string =>
	text
		.normalize('NFD')
		.replaceAll(/\p{Diacritic}/gu, '')
		.toLowerCase();

/** Lower is better; undefined means no match. */
// Edited by LLM, model GPT-6
function score(airport: Airport, query: string): number | undefined {
	if (fold(airport.code) === query || airport.icao.toLowerCase() === query) return 0;
	const city = fold(airport.city);
	const name = fold(airport.name);
	if (city.startsWith(query)) return 1;
	const keywords = fold(airport.keywords);
	const aliases = keywords.split(',').map((keyword) => keyword.trim());
	if (name.startsWith(query) || aliases.some((alias) => alias.startsWith(query))) return 2;
	if ([city, name, keywords].some((field) => field.includes(query))) return 3;
	return undefined;
}

export function searchAirports(airports: Airports, query: string, limit = 8): Airport[] {
	const wanted = fold(query.trim());
	if (wanted === '') return [];
	const matches: { airport: Airport; rank: number }[] = [];
	for (const airport of airports.values()) {
		const rank = score(airport, wanted);
		if (rank !== undefined) matches.push({ airport, rank });
	}
	// Big airports are usually the wanted ones, and their names tend to say "International".
	const minor = (a: Airport): number => (a.name.includes('International') ? 0 : 1);
	return matches
		.sort((a, b) => a.rank - b.rank || minor(a.airport) - minor(b.airport))
		.slice(0, limit)
		.map((match) => match.airport);
}
