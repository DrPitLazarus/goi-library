<script lang="ts">
	import { page } from '$app/state';
	import ReferenceItemList from '#lib/components/ReferenceItemList.svelte';
	import ServerConfigVersionSelect from '#lib/components/ServerConfigVersionSelect.svelte';

	let { data } = $props();
	let profilePictures = $derived(data.profilePictures);

	const assets = import.meta.glob('#lib/assets/items/profile-pictures/*.webp', { eager: true });

	function getImage(filename: string) {
		return (
			assets[`/src/lib/assets/items/profile-pictures/item${filename}.webp`] as { default: string }
		)?.default;
	}
</script>

<h1>{page.data.title}</h1>

<p>
	Profile pictures sorted by ID. There are {profilePictures.length} profile pictures.
	<br />
	<i>Not sure if "Release Valve" is real, no image for "Colorful Jerks".</i>
</p>

<ServerConfigVersionSelect
	versions={data.serverConfig.versions}
	selectedVersionId={data.serverConfig.selectedVersion?.id ?? null}
	latestVersionId={data.serverConfig.latestVersion?.id ?? null}
/>

<ReferenceItemList
	items={profilePictures}
	{getImage}
	imageAlt="Profile avatar."
	imageClass="h-[175px] w-[175px]"
	formatDescription={true}
	selectedVersionId={data.serverConfig.selectedVersion?.id ?? null}
	latestVersionId={data.serverConfig.latestVersion?.id ?? null}
/>
