import { Temporal } from 'temporal-polyfill';
import type { Airports } from './airports.ts';
import type { Flight } from './flight.ts';

/**
 * Time in the air and on the ground between the two local times, in minutes.
 * No arrival date is stored: it is the first one that puts arrival after departure,
 * which covers overnight flights and crossing the date line in either direction.
 */
export function durationMinutes(flight: Flight, airports: Airports): number | undefined {
	const origin = airports.get(flight.from)?.timeZone;
	const destination = airports.get(flight.to)?.timeZone;
	const { departureTime, arrivalTime } = flight;
	if (!origin || !destination || !departureTime || !arrivalTime) return undefined;

	const departure = Temporal.PlainDateTime.from(`${flight.date}T${departureTime}`).toZonedDateTime(
		origin
	);
	for (const days of [-1, 0, 1, 2]) {
		const arrival = Temporal.PlainDate.from(flight.date)
			.add({ days })
			.toPlainDateTime(Temporal.PlainTime.from(arrivalTime))
			.toZonedDateTime(destination);
		const minutes = departure.until(arrival).total('minutes');
		if (minutes > 0) return minutes;
	}
	return undefined;
}
