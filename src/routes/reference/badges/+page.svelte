<script lang="ts">
	import { page } from '$app/state';
	import ReferenceItemList from '#lib/components/ReferenceItemList.svelte';
	import ServerConfigVersionSelect from '#lib/components/ServerConfigVersionSelect.svelte';

	let { data } = $props();
	let items = $derived(
		data.badges.map((badge) => ({
			...badge,
			displayName: badge.nameTextEn || badge.name,
			secondaryName:
				badge.nameTextEn !== badge.name && badge.nameTextEn.length ? badge.name : undefined,
		})),
	);

	const assets = import.meta.glob('#lib/assets/items/badges/*.webp', { eager: true });

	function getImage(filename: string) {
		return (assets[`/src/lib/assets/items/badges/item${filename}.webp`] as { default: string })
			?.default;
	}
</script>

<h1>{page.data.title}</h1>

<p>
	Badges sorted by ID. There are {data.badges.length} badges.
	<br />
	<i> Missing images for "Japanese Tournament", "Second Anniversary", and all BFA. </i>
</p>

<ServerConfigVersionSelect
	versions={data.serverConfig.versions}
	selectedVersionId={data.serverConfig.selectedVersion?.id ?? null}
	latestVersionId={data.serverConfig.latestVersion?.id ?? null}
/>

<ReferenceItemList
	{items}
	{getImage}
	imageAlt="Badge."
	imageClass="h-[175px] w-[175px]"
	selectedVersionId={data.serverConfig.selectedVersion?.id ?? null}
	latestVersionId={data.serverConfig.latestVersion?.id ?? null}
/>
