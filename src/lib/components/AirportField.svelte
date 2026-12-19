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
	<Combobox.Root type="single" bind:value bind:open inputValue={value}>
		<div class={['field label border', { invalid }]}>
			<Combobox.Input
				{id}
				placeholder=" "
				autocomplete="off"
				aria-invalid={invalid}
				oninput={(event) => {
					// Typed text is kept, so that a known code can be entered without picking it.
					query = event.currentTarget.value;
					value = query.trim().toUpperCase();
					open = true;
				}}
			/>
			<label for={id}>{label}</label>
			{#if selected}
				<span class="helper">{selected.name}</span>
			{/if}
		</div>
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
</div>

<style>
	div :global([data-combobox-content]) {
		background: var(--surface-container);
		color: var(--on-surface);
		border-radius: 0.25rem;
		box-shadow: var(--elevate2);
		max-width: 24rem;
		max-height: 20rem;
		overflow-y: auto;
		padding-block: 0.5rem;
		z-index: 200;
	}

	div :global([data-combobox-item]) {
		padding: 0.75rem 1rem;
		cursor: pointer;
	}

	div :global([data-combobox-item][data-highlighted]) {
		background: var(--secondary-container);
		color: var(--on-secondary-container);
	}
</style>
