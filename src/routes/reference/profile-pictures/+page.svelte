<script lang="ts">
	import { page } from '$app/state';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import SafeFormattedText from '#lib/components/SafeFormattedText.svelte';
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

<table>
	{#each profilePictures as profilePicture}
		<tbody>
			<tr>
				<td>
					<img
						src={getImage(profilePicture.id.toString())}
						alt="Profile avatar."
						height="256"
						width="256"
						loading="lazy"
					/>
				</td>
				<td>
					<h3 class="mt-0">
						{profilePicture.name}
						{#if profilePicture.changeType === 'added'}
							<Badge class="ml-2">Added</Badge>
						{:else if profilePicture.changeType === 'modified'}
							<Badge variant="secondary" class="ml-2">Modified</Badge>
						{/if}
					</h3>
					<p><SafeFormattedText text={profilePicture.descriptionTextEn} /></p>
				</td>
			</tr>
		</tbody>
	{/each}
</table>

<style>
	table {
		& img {
			height: 175px;
			width: 175px;
		}
	}
</style>
