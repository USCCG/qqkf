<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';

	interface Props {
		title: string;
		action: string;
		onaccept: (share: boolean) => Promise<void>;
		ondecline: () => void | Promise<void>;
	}

	let { title, action, onaccept, ondecline }: Props = $props();
	let share = $state(false);

	// Authored by LLM, model GPT-6
	function accept(): void {
		void onaccept(share);
	}

	// Authored by LLM, model GPT-6
	function decline(): void {
		void ondecline();
	}
</script>

<article class="round secondary-container">
	<h2>{title}</h2>
	<label class="checkbox">
		<input type="checkbox" bind:checked={share} />
		<span>{m.share_my_flights()}</span>
	</label>
	<p>{m.share_explain()}</p>
	<nav>
		<button type="button" onclick={accept}>{action}</button>
		<button type="button" class="border" onclick={decline}>{m.decline()}</button>
	</nav>
</article>
