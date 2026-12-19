<script lang="ts">
	import type { Ranking, Stats } from '#lib/domain/stats.ts';
	import { formatDuration } from '#lib/format.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';

	let { stats }: { stats: Stats } = $props();

	const number = new Intl.NumberFormat(getLocale());
	const regions = new Intl.DisplayNames(getLocale(), { type: 'region' });

	const tables = $derived<[title: string, rows: Ranking][]>([
		[m.stats_years(), stats.years],
		[m.stats_airports(), stats.airports],
		[m.stats_countries(), stats.countries.map(([code, n]) => [regions.of(code) ?? code, n])],
		[m.field_airline(), stats.airlines],
		[m.field_aircraft_type(), stats.aircraft]
	]);
</script>

<dl>
	<dt>{m.stats_flights()}</dt>
	<dd>{number.format(stats.flights)}</dd>
	<dt>{m.stats_distance()}</dt>
	<dd>{m.kilometres({ km: number.format(stats.distanceKm) })}</dd>
	<dt>{m.field_duration()}</dt>
	<dd>
		{formatDuration(stats.minutes)}
		<small>{m.stats_timed({ count: stats.timedFlights })}</small>
	</dd>
</dl>

{#each tables as [title, rows] (title)}
	{#if rows.length > 0}
		<table>
			<caption>{title} ({number.format(rows.length)})</caption>
			<tbody>
				{#each rows.slice(0, 10) as [name, count] (name)}
					<tr>
						<th scope="row">{name}</th>
						<td>{number.format(count)}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	{/if}
{/each}

<style>
	table {
		width: 100%;
		margin-block: 1rem;
		border-collapse: collapse;
	}

	caption,
	th {
		text-align: start;
	}

	caption {
		font-weight: bold;
	}

	th {
		font-weight: normal;
	}

	td {
		text-align: end;
	}
</style>
