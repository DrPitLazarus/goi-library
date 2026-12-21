<script lang="ts">
	import { page } from '$app/state';
	import ReferenceItemList from '#lib/components/ReferenceItemList.svelte';
	import ServerConfigVersionSelect from '#lib/components/ServerConfigVersionSelect.svelte';

	let { data } = $props();
	let decals = $derived(data.decals);
	let workshopCount = $derived(decals.filter((decal) => decal.workshop).length);

	const assets = import.meta.glob('#lib/assets/items/decals/*.webp', { eager: true });

	function getImage(filename: string) {
		return (assets[`/src/lib/assets/items/decals/item${filename}.webp`] as { default: string })
			?.default;
	}
</script>

<h1>{page.data.title}</h1>

<p>
	Decals sorted by ID. There are {decals.length} decals,
	{workshopCount} are from the
	<a
		target="_blank"
		href="https://steamcommunity.com/workshop/browse/?appid=209080&browsesort=accepted&requiredtags%5B%5D=Decals"
	>
		Steam Workshop
	</a>.
	<br /><i>Some newer decals may not have images.</i>
</p>

<ServerConfigVersionSelect
	versions={data.serverConfig.versions}
	selectedVersionId={data.serverConfig.selectedVersion?.id ?? null}
	latestVersionId={data.serverConfig.latestVersion?.id ?? null}
/>

<ReferenceItemList
	items={decals}
	{getImage}
	imageAlt="Decal."
	imageClass="h-[128px] w-[128px]"
	formatDescription={true}
	selectedVersionId={data.serverConfig.selectedVersion?.id ?? null}
	latestVersionId={data.serverConfig.latestVersion?.id ?? null}
/>
