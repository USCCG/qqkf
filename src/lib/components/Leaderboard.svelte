<script lang="ts">
	import TauntForm from '#lib/components/TauntForm.svelte';
	import { type Prize, prizes } from '#lib/domain/prizes.ts';
	import { winners } from '#lib/domain/scores.ts';
	import { formatDuration } from '#lib/format.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import type { Group } from '#lib/social/db.ts';

	let { group, myId }: { group: Group; myId: string } = $props();

	const number = new Intl.NumberFormat(getLocale());

	function format(prize: Prize, value: number): string {
		if (prize.unit === 'km') return m.kilometres({ km: number.format(value) });
		return prize.unit === 'minutes' ? formatDuration(value) : number.format(value);
	}

	/** Those whose app computed this prize, best first. */
	const ranking = (prize: string): { userId: string; name: string; total: number }[] =>
		group.members
			.flatMap(({ userId, name, scores }) => {
				const total = scores[prize];
				return total === undefined ? [] : [{ userId, name, total }];
			})
			.sort((a, b) => b.total - a.total);
</script>

{#each prizes as prize (prize.id)}
	{@const best = winners(group.members, prize.id)}
	<article class="border round">
		<table class="stripes">
			<caption>{prize.title()}</caption>
			<tbody>
				{#each ranking(prize.id) as member (member.userId)}
					<tr>
						<th scope="row">
							{member.name}
							{#if best.includes(member.userId)}
								<span class="chip primary">{m.winner()}</span>
							{/if}
						</th>
						<td class="right-align">{format(prize, member.total)}</td>
					</tr>
				{/each}
			</tbody>
		</table>
		{#if prize.about}
			<small>{prize.about()}</small>
		{/if}
		<!-- Only those in the lead get a say, whatever they have written. -->
		{#each group.members.filter((member) => best.includes(member.userId)) as member (member.userId)}
			{@const text = member.taunts[prize.id]}
			{#if text}
				<blockquote>{m.taunt_quote({ text, name: member.name })}</blockquote>
			{/if}
		{/each}
		{#if best.includes(myId)}
			<TauntForm groupId={group.id} prize={prize.id} posted={group.taunts[prize.id] ?? ''} />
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
