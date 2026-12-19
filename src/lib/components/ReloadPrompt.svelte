<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { useRegisterSW } from 'virtual:pwa-register/svelte';

	const { needRefresh, updateServiceWorker } = useRegisterSW();
</script>

{#if $needRefresh}
	<div role="alert">
		{m.update_available()}
		<button type="button" onclick={() => void updateServiceWorker()}>{m.update_reload()}</button>
		<button
			type="button"
			onclick={() => {
				needRefresh.set(false);
			}}
		>
			{m.update_later()}
		</button>
	</div>
{/if}
