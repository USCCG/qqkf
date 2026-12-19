import type { Cabin } from './domain/flight.ts';
import { m } from './paraglide/messages.js';

export const cabinNames: Record<Cabin, () => string> = {
	economy: m.cabin_economy,
	premium: m.cabin_premium,
	business: m.cabin_business,
	first: m.cabin_first
};
