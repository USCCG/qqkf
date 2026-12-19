import { m } from './paraglide/messages.js';
import { getLocale } from './paraglide/runtime.js';

/** Formats a YYYY-MM-DD calendar date without shifting it into another time zone. */
export function formatDate(date: string): string {
	return new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium', timeZone: 'UTC' }).format(
		new Date(`${date}T00:00:00Z`)
	);
}

export function formatDuration(minutes: number): string {
	return m.duration({ hours: Math.floor(minutes / 60), minutes: minutes % 60 });
}

export function formatTime(timestamp: number): string {
	return new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium', timeStyle: 'short' }).format(
		timestamp
	);
}
