/** A source of routes for flight numbers. Other providers can implement this later. */
export interface FlightLookup {
	/** The legs flown under a flight number; empty if unknown. Throws if the source fails. */
	route(flightNumber: string): Promise<Route[]>;
}

export interface Route {
	from: string;
	to: string;
	airline: string;
}
