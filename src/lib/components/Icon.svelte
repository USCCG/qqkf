<script lang="ts" module>
	import add from '@material-symbols/svg-400/outlined/add.svg?raw';
	import book from '@material-symbols/svg-400/outlined/menu_book.svg?raw';
	import chart from '@material-symbols/svg-400/outlined/bar_chart.svg?raw';
	import chevron from '@material-symbols/svg-400/outlined/chevron_right.svg?raw';
	import group from '@material-symbols/svg-400/outlined/group.svg?raw';
	import map from '@material-symbols/svg-400/outlined/map.svg?raw';
	import settings from '@material-symbols/svg-400/outlined/settings.svg?raw';

	/** Only the outline is kept, so that the icon takes the text colour. */
	const outline = (svg: string): string => /d="([^"]+)"/.exec(svg)?.[1] ?? '';

	const paths = {
		add: outline(add),
		book: outline(book),
		chart: outline(chart),
		chevron: outline(chevron),
		group: outline(group),
		map: outline(map),
		settings: outline(settings)
	};
	export type IconName = keyof typeof paths;
</script>

<script lang="ts">
	let { name }: { name: IconName } = $props();
</script>

<i aria-hidden="true">
	<svg viewBox="0 -960 960 960"><path d={paths[name]} /></svg>
</i>
