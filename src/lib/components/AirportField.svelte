<script lang="ts">
	import { Combobox } from 'bits-ui';
	import { type Airports, searchAirports } from '#lib/domain/airports.ts';

	interface Props {
		label: string;
		value: string;
		airports: Airports | undefined;
		invalid: boolean;
	}

	let { label, value = $bindable(), airports, invalid }: Props = $props();

	const id = $props.id();
	let query = $state('');
	let open = $state(false);
	const matches = $derived(airports ? searchAirports(airports, query) : []);
	const selected = $derived(airports?.get(value));
</script>

<div>
	<label for={id}>{label}</label>
	<Combobox.Root type="single" bind:value bind:open inputValue={value}>
		<Combobox.Input
			{id}
			autocomplete="off"
			aria-invalid={invalid}
			oninput={(event) => {
				// Typed text is kept, so that a known code can be entered without picking it.
				query = event.currentTarget.value;
				value = query.trim().toUpperCase();
				open = true;
			}}
		/>
		{#if matches.length > 0}
			<Combobox.Content>
				{#each matches as airport (airport.code)}
					<Combobox.Item value={airport.code} label={airport.code}>
						<b>{airport.code}</b>
						{airport.name}
					</Combobox.Item>
				{/each}
			</Combobox.Content>
		{/if}
	</Combobox.Root>
	{#if selected}
		<small>{selected.name}</small>
	{/if}
</div>

<style>
	div :global([data-combobox-content]) {
		background: Canvas;
		border: 1px solid GrayText;
		max-width: 24rem;
		padding: 0.25rem;
		z-index: 1;
	}

	div :global([data-combobox-item][data-highlighted]) {
		background: Highlight;
		color: HighlightText;
	}
</style>
