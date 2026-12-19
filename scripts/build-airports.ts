// Rebuilds static/data/airports.json from OurAirports (public domain).
import tzLookup from '@photostructure/tz-lookup';
import { writeFileSync } from 'node:fs';
import Papa from 'papaparse';
import * as v from 'valibot';

const source = 'https://davidmegginson.github.io/ourairports-data/airports.csv';

const row = v.object({
	type: v.string(),
	name: v.string(),
	latitude_deg: v.pipe(v.string(), v.toNumber(), v.minValue(-90), v.maxValue(90)),
	longitude_deg: v.pipe(v.string(), v.toNumber(), v.minValue(-180), v.maxValue(180)),
	iso_country: v.string(),
	municipality: v.string(),
	iata_code: v.string(),
	icao_code: v.string(),
	// Other names and the metro area, often in the local language.
	keywords: v.string()
});

// Where two rows share an IATA code, the larger airport wins.
const rank = ['large_airport', 'medium_airport', 'small_airport', 'seaplane_base', 'heliport'];

const response = await fetch(source);
if (!response.ok) throw new Error(`${source}: ${String(response.status)}`);
const { data } = Papa.parse(await response.text(), { header: true, skipEmptyLines: true });

const airports = v
	.parse(v.array(row), data)
	.filter((a) => /^[A-Z]{3}$/.test(a.iata_code) && rank.includes(a.type))
	.sort((a, b) => rank.indexOf(a.type) - rank.indexOf(b.type));

const byCode = new Map<string, unknown[]>();
for (const a of airports) {
	if (byCode.has(a.iata_code)) continue;
	const [lat, lon] = [a.latitude_deg, a.longitude_deg].map((n) => Math.round(n * 1e4) / 1e4);
	const zone = tzLookup(a.latitude_deg, a.longitude_deg);
	byCode.set(a.iata_code, [
		a.iata_code,
		a.name,
		a.municipality,
		a.iso_country,
		lat,
		lon,
		zone,
		a.keywords,
		a.icao_code
	]);
}
if (byCode.size < 5000) throw new Error(`Only ${String(byCode.size)} airports; bad download?`);

// One airport per line, sorted, so that monthly refreshes give readable diffs.
const lines = [...byCode.keys()].sort().map((code) => JSON.stringify(byCode.get(code)));
writeFileSync('static/data/airports.json', `[\n${lines.join(',\n')}\n]\n`);
console.log(`Wrote ${String(lines.length)} airports`);
