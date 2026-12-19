<script lang="ts">
	import type { Ranking, Stats } from '#lib/domain/stats.ts';
	import { formatDuration } from '#lib/format.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';

	let { stats }: { stats: Stats } = $props();

	const number = new Intl.NumberFormat(getLocale());
	const regions = new Intl.DisplayNames(getLocale(), { type: 'region' });

	const totals = $derived<[title: string, value: string, note?: string][]>([
		[m.stats_flights(), number.format(stats.flights)],
		[m.stats_distance(), m.kilometres({ km: number.format(stats.distanceKm) })],
		[
			m.field_duration(),
			formatDuration(stats.minutes),
			m.stats_timed({ count: stats.timedFlights })
		]
	]);

	const tables = $derived<[title: string, rows: Ranking][]>([
		[m.stats_years(), stats.years],
		[m.stats_airports(), stats.airports],
		[m.stats_countries(), stats.countries.map(([code, n]) => [regions.of(code) ?? code, n])],
		[m.field_airline(), stats.airlines],
		[m.field_aircraft_type(), stats.aircraft]
	]);
</script>

<dl class="grid">
	{#each totals as [title, value, note] (title)}
		<div class="s12 m4">
			<article class="round primary-container">
				<dt>{title}</dt>
				<dd>{value}</dd>
				{#if note}
					<small>{note}</small>
				{/if}
			</article>
		</div>
	{/each}
</dl>

{#each tables as [title, rows] (title)}
	{#if rows.length > 0}
		<article class="border round">
			<table class="stripes">
				<caption>{title} ({number.format(rows.length)})</caption>
				<tbody>
					{#each rows.slice(0, 10) as [name, count] (name)}
						<tr>
							<th scope="row">{name}</th>
							<td class="right-align">{number.format(count)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</article>
	{/if}
{/each}

<style>
	dd {
		margin: 0;
		font-size: 1.75rem;
	}

	caption,
	th {
		text-align: start;
	}

	caption {
		font-weight: bold;
		margin-block-end: 0.5rem;
	}

	th {
		font-weight: normal;
	}
</style>
