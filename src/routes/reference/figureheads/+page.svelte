<script lang="ts">
	import { page } from '$app/state';
	import ReferenceItemList from '#lib/components/ReferenceItemList.svelte';
	import ServerConfigVersionSelect from '#lib/components/ServerConfigVersionSelect.svelte';

	let { data } = $props();
	let figureheads = $derived(data.figureheads);

	const assets = import.meta.glob('#lib/assets/items/figureheads/*.webp', { eager: true });

	function getImage(filename: string) {
		return (assets[`/src/lib/assets/items/figureheads/item${filename}.webp`] as { default: string })
			?.default;
	}
</script>

<h1>{page.data.title}</h1>

<p>Figureheads sorted by ID. There are {figureheads.length} figureheads.</p>

<ServerConfigVersionSelect
	versions={data.serverConfig.versions}
	selectedVersionId={data.serverConfig.selectedVersion?.id ?? null}
	latestVersionId={data.serverConfig.latestVersion?.id ?? null}
/>

<ReferenceItemList
	items={figureheads}
	{getImage}
	imageAlt="Figurehead."
	imageClass="min-w-[175px]"
	selectedVersionId={data.serverConfig.selectedVersion?.id ?? null}
	latestVersionId={data.serverConfig.latestVersion?.id ?? null}
/>
