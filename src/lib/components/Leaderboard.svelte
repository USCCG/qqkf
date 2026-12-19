<script lang="ts">
	import TauntForm from '#lib/components/TauntForm.svelte';
	import { type Metric, metrics, winners } from '#lib/domain/scores.ts';
	import { formatDuration } from '#lib/format.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import type { Group } from '#lib/social/db.ts';

	let { group, myId }: { group: Group; myId: string } = $props();

	const members = $derived(group.members);

	const number = new Intl.NumberFormat(getLocale());
	const titles: Record<Metric, () => string> = {
		flights: m.stats_flights,
		distanceKm: m.stats_distance,
		minutes: m.metric_time,
		airports: m.stats_airports,
		countries: m.stats_countries,
		airlines: m.metric_airlines
	};

	function format(metric: Metric, value: number): string {
		if (metric === 'distanceKm') return m.kilometres({ km: number.format(value) });
		return metric === 'minutes' ? formatDuration(value) : number.format(value);
	}
</script>

{#each metrics as metric (metric)}
	{@const best = winners(members, metric)}
	<article class="border round">
		<table class="stripes">
			<caption>{titles[metric]()}</caption>
			<tbody>
				{#each members.toSorted((a, b) => b.scores[metric] - a.scores[metric]) as member (member.userId)}
					<tr>
						<th scope="row">
							{member.name}
							{#if best.includes(member.userId)}
								<span class="chip primary">{m.winner()}</span>
							{/if}
						</th>
						<td class="right-align">{format(metric, member.scores[metric])}</td>
					</tr>
				{/each}
			</tbody>
		</table>
		<!-- Only those in the lead get a say, whatever they have written. -->
		{#each members.filter((member) => best.includes(member.userId)) as member (member.userId)}
			{@const text = member.taunts[metric]}
			{#if text}
				<blockquote>{m.taunt_quote({ text, name: member.name })}</blockquote>
			{/if}
		{/each}
		{#if best.includes(myId)}
			<TauntForm groupId={group.id} {metric} posted={group.taunts[metric] ?? ''} />
		{/if}
	</article>
{/each}

<style>
	article {
		margin-block-end: 1rem;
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
