<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';

	interface Props extends Omit<HTMLInputAttributes, 'value' | 'class'> {
		label: string;
		value: string;
		invalid?: boolean;
	}

	let { label, value = $bindable(), invalid = false, ...rest }: Props = $props();

	const id = $props.id();
</script>

<!-- A Material outlined text field. The label follows the input so that CSS can float it. -->
<div class={['field label border', { invalid }]}>
	<input {id} placeholder=" " {...rest} bind:value aria-invalid={invalid} />
	<label for={id}>{label}</label>
</div>
