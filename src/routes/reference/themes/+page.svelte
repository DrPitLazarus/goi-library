<script lang="ts">
	import { page } from '$app/state';
	import ReferenceItemList from '#lib/components/ReferenceItemList.svelte';
	import ServerConfigVersionSelect from '#lib/components/ServerConfigVersionSelect.svelte';

	let { data } = $props();
	let themes = $derived(data.themes);

	const assets = import.meta.glob('#lib/assets/items/themes/*.webp', { eager: true });

	function getImage(filename: string) {
		return (assets[`/src/lib/assets/items/themes/item${filename}.webp`] as { default: string })
			?.default;
	}
</script>

<h1>{page.data.title}</h1>

<p>Themes sorted by ID. There are {themes.length} themes.</p>

<ServerConfigVersionSelect
	versions={data.serverConfig.versions}
	selectedVersionId={data.serverConfig.selectedVersion?.id ?? null}
	latestVersionId={data.serverConfig.latestVersion?.id ?? null}
/>

<ReferenceItemList
	items={themes}
	{getImage}
	imageAlt="Theme."
	imageClass="min-w-[175px]"
	formatDescription={true}
	selectedVersionId={data.serverConfig.selectedVersion?.id ?? null}
	latestVersionId={data.serverConfig.latestVersion?.id ?? null}
/>
