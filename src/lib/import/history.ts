import { asset } from '$app/paths';
import * as v from 'valibot';
import { loadAirports } from '../airports.ts';
import type { FlightFields } from '../domain/form.ts';
import { flightDraftSchema } from '../domain/flight.ts';

// Accept only tracker data. Seat, cabin, privacy, source and notes belong to the logbook.
export const historySchema = v.object({
	...v.pick(flightDraftSchema, [
		'date',
		'from',
		'to',
		'aircraftType',
		'registration',
		'departureTime',
		'arrivalTime',
		'airline'
	]).entries,
	flightNumber: v.unwrap(flightDraftSchema.entries.flightNumber)
});

const airlines = v.array(v.strictTuple([v.string(), v.string(), v.string()]));
const detail =
	/^\/live\/flight\/([A-Z0-9]{2}|[A-Z]{3})(\d{1,4}[A-Z]?)\/history\/(\d{4})(\d\d)(\d\d)\/(\d\d)(\d\d)Z\/([A-Z]{3,4})\/([A-Z]{3,4})\/?$/i;

// Authored by LLM, model GPT-6
export async function flightAwareLinks(
	text: string
): Promise<{ fields: Partial<FlightFields>; alternate: string }[]> {
	const links = [...new Set(text.split(/\s+/))];
	if (links.length > 2) throw new Error('Too many links');
	const [airports, response] = await Promise.all([
		loadAirports(),
		fetch(asset('data/airlines.json'))
	]);
	const carriers = v.parse(airlines, await response.json());
	// Authored by LLM, model GPT-6
	const codes = new Map([...airports.values()].map((airport) => [airport.icao, airport]));
	// Authored by LLM, model GPT-6
	return links.map((link) => {
		const url = new URL(link);
		const [, prefix, number, year, month, day, hour, minute, from, to] =
			detail.exec(url.pathname.toUpperCase()) ?? [];
		if (
			url.protocol !== 'https:' ||
			!/(^|\.)flightaware\.com$/.test(url.hostname) ||
			!from ||
			!to ||
			!prefix ||
			!number ||
			!year ||
			!month ||
			!day ||
			!hour ||
			!minute
		)
			throw new Error('Expected a FlightAware history link');
		const origin = airports.get(from) ?? codes.get(from);
		const destination = airports.get(to) ?? codes.get(to);
		const stamp = `${year}-${month}-${day}T${hour}:${minute}:00.000Z`;
		const instant = new Date(stamp);
		if (!origin || !destination || instant.toISOString() !== stamp)
			throw new Error('Invalid route or date');
		// The URL identifies a scheduled instant, not an observed departure time.
		const date = new Intl.DateTimeFormat('sv-SE', { timeZone: origin.timeZone }).format(instant);
		// Authored by LLM, model GPT-6
		const matches = carriers.filter(([iata, icao]) => prefix === iata || prefix === icao);
		const [iata, icao, airline] = matches.length === 1 ? (matches[0] ?? []) : [];
		const suffix = number.replace(/^0+(?=\d)/, '');
		return {
			fields: {
				date,
				from: origin.code,
				to: destination.code,
				flightNumber: (iata ?? prefix) + suffix,
				airline: airline ?? ''
			},
			alternate: (icao ?? prefix) + suffix
		};
	});
}

// Authored by LLM, model GPT-6
function normalizeNumber(number: string): string {
	return number
		.trim()
		.toUpperCase()
		.replace(' ', '')
		.replace(/^([A-Z0-9]{2}|[A-Z]{3})0+(?=\d)/, '$1');
}

// Edited by LLM, model GPT-6
export function fillHistory(
	fields: FlightFields,
	incoming: Partial<FlightFields>,
	alternate = ''
): boolean {
	const number = normalizeNumber(fields.flightNumber);
	if (number && number !== normalizeNumber(incoming.flightNumber ?? '') && number !== alternate)
		return false;
	for (const key of ['date', 'from', 'to'] as const) {
		if (fields[key] && fields[key].trim().toUpperCase() !== incoming[key]) return false;
	}
	// A pass owns these fields even if its barcode omitted a value or the user cleared it.
	if (fields.source !== 'boarding-pass') {
		for (const key of ['date', 'from', 'to', 'flightNumber'] as const) {
			fields[key] ||= incoming[key] ?? '';
		}
	}
	for (const key of [
		'airline',
		'aircraftType',
		'registration',
		'departureTime',
		'arrivalTime'
	] as const) {
		fields[key] ||= incoming[key] ?? '';
	}
	return true;
}
