import Papa from 'papaparse';
import type { Airports } from '../domain/airports.ts';
import type { Flight } from '../domain/flight.ts';

// The same column names as a myFlightradar24 export, so the file can be imported again here.

// Edited by LLM, model GPT-6
export function toCsv(flights: readonly Flight[], airports: Airports): string {
	/** "London (LHR/EGLL)", the form the importer reads. */
	const airport = (code: string): string => {
		const known = airports.get(code);
		return `${known?.city ?? ''} (${code}/${known?.icao ?? ''})`.trim();
	};
	return Papa.unparse(
		// Edited by LLM, model GPT-6
		flights.map((flight) => ({
			Date: flight.date,
			'Flight number': flight.flightNumber ?? '',
			From: airport(flight.from),
			To: airport(flight.to),
			'Dep time': flight.departureTime ?? '',
			'Arr time': flight.arrivalTime ?? '',
			Airline: flight.airline ?? '',
			Aircraft: flight.aircraftType ?? '',
			Registration: flight.registration ?? '',
			'Seat number': flight.seat ?? '',
			Note: flight.note ?? '',
			'Quanqiukefei visibility': flight.visibility,
			'Quanqiukefei cabin': flight.cabin ?? ''
		})),
		// Stops a spreadsheet from running a note that starts with "=" as a formula.
		{ escapeFormulae: true }
	);
}
