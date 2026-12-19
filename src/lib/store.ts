import { FlightStore } from './db/flights.ts';

/** The app's one database connection. */
export const flights = new FlightStore();
