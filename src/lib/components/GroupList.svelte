<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import JoinRequests from '#lib/components/JoinRequests.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import type { Period } from '#lib/domain/scores.ts';
	import { live } from '#lib/live.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { groups, socialDb } from '#lib/social/client.ts';

	const all = live(() => socialDb.groups.toArray());
	const year = new Date().getFullYear();
	const years = [year + 1, year, year - 1].map(String);

	let name = $state('');
	let period = $state<Period>(String(year));

	async function create(event: SubmitEvent): Promise<void> {
		event.preventDefault();
		if (!name.trim()) return;
		const id = await (await groups()).create(name.trim().slice(0, 60), period);
		await goto(resolve('/groups/[id]', { id }));
	}
</script>

<h2>{m.groups()}</h2>
<JoinRequests />
{#each $all ?? [] as group (group.id)}
	<article class="border round no-padding">
		<a class="row padding wave" href={resolve('/groups/[id]', { id: group.id })}>
			<b class="max">{group.name}</b>
			<span class="chip">{group.period === 'all' ? m.season_all() : group.period}</span>
		</a>
	</article>
{/each}

<form onsubmit={create}>
	<TextField label={m.group_name()} bind:value={name} maxlength={60} required />
	<div class="field label border">
		<select id="season" bind:value={period}>
			{#each years as option (option)}
				<option value={option}>{option}</option>
			{/each}
			<option value="all">{m.season_all()}</option>
		</select>
		<label for="season">{m.group_season()}</label>
	</div>
	<button type="submit" class="border">{m.group_create()}</button>
</form>

<style>
	a {
		color: inherit;
		border-radius: inherit;
	}
</style>
