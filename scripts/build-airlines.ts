// Rebuilds static/data/airlines.json from vradarserver/standing-data (CC0).
import { writeFileSync } from 'node:fs';
import Papa from 'papaparse';
import * as v from 'valibot';

const source =
	'https://raw.githubusercontent.com/vradarserver/standing-data/main/airlines/schema-01/airlines.csv';

const row = v.object({ Name: v.string(), ICAO: v.string(), IATA: v.string() });

const response = await fetch(source);
if (!response.ok) throw new Error(`${source}: ${String(response.status)}`);
const { data } = Papa.parse((await response.text()).replace(/^\uFEFF/, ''), {
	header: true,
	skipEmptyLines: true
});

// Only airlines with both codes can translate between passenger and tracking flight numbers.
const lines = v
	.parse(v.array(row), data)
	.filter((a) => /^[A-Z0-9]{2}$/.test(a.IATA) && /^[A-Z]{3}$/.test(a.ICAO))
	.map((a) => JSON.stringify([a.IATA, a.ICAO, a.Name]))
	.sort();
if (lines.length < 500) throw new Error(`Only ${String(lines.length)} airlines; bad download?`);

writeFileSync('static/data/airlines.json', `[\n${lines.join(',\n')}\n]\n`);
console.log(`Wrote ${String(lines.length)} airlines`);
