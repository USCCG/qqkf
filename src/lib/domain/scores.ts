import * as v from 'valibot';

// What group members are compared on. Totals only, so that no flight has to be shared.
// Kept apart from the computing of them, which needs heavy libraries.

/**
 * Keyed by prize id. Any well-formed key is accepted and kept, so that versions of the app
 * with different prizes can be in one group.
 */
export const byPrize = <const Item extends v.GenericSchema>(
	item: Item
): v.GenericSchema<unknown, Record<string, v.InferOutput<Item>>> =>
	v.pipe(
		v.record(v.pipe(v.string(), v.regex(/^[A-Za-z][A-Za-z0-9-]{0,39}$/)), item),
		v.maxEntries(50)
	);

export const scoresSchema = byPrize(v.pipe(v.number(), v.safeInteger(), v.minValue(0)));
/** A prize that is missing was not computed by that member's app. */
export type Scores = v.InferOutput<typeof scoresSchema>;

/** A group competes over one calendar year, or over everything. */
export const periodSchema = v.union([v.literal('all'), v.pipe(v.string(), v.regex(/^\d{4}$/))]);
export type Period = v.InferOutput<typeof periodSchema>;

/** Everyone sharing the highest total. Nobody wins alone, or with nothing. */
export function winners(
	members: readonly { userId: string; scores: Scores }[],
	prize: string
): string[] {
	const totals = members.flatMap((member) => member.scores[prize] ?? []);
	if (totals.length < 2) return [];
	const best = Math.max(...totals);
	if (best === 0) return [];
	return members.filter((member) => member.scores[prize] === best).map((member) => member.userId);
}
