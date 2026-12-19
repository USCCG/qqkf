import { liveQuery } from 'dexie';
import { type Readable, readable } from 'svelte/store';

/** A database query as a store that stays current; undefined until the first result. */
export function live<T>(query: () => Promise<T>): Readable<T | undefined> {
	return readable<T | undefined>(undefined, (set) => {
		const subscription = liveQuery(query).subscribe(set);
		return () => {
			subscription.unsubscribe();
		};
	});
}
