<script lang="ts">
	import { page } from '$app/state';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import SafeFormattedText from '#lib/components/SafeFormattedText.svelte';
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

<table>
	{#each decals as decal}
		<tbody>
			<tr>
				<td>
					<img
						src={getImage(decal.id.toString())}
						alt="Decal."
						height="256"
						width="256"
						loading="lazy"
					/>
				</td>
				<td>
					<h3 class="mt-0">
						{decal.name}
						{#if decal.changeType === 'added'}
							<Badge class="ml-2">Added</Badge>
						{:else if decal.changeType === 'modified'}
							<Badge variant="secondary" class="ml-2">Modified</Badge>
						{/if}
					</h3>
					<p><SafeFormattedText text={decal.descriptionTextEn} /></p>
				</td>
			</tr>
		</tbody>
	{/each}
</table>

<style>
	table img {
		height: 128px;
		width: 128px;
	}
</style>
