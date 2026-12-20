<script lang="ts">
	import { page } from '$app/state';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import ServerConfigVersionSelect from '#lib/components/ServerConfigVersionSelect.svelte';

	let { data } = $props();
	let badges = $derived(data.badges);

	const assets = import.meta.glob('#lib/assets/items/badges/*.webp', { eager: true });

	function getImage(filename: string) {
		return (assets[`/src/lib/assets/items/badges/item${filename}.webp`] as { default: string })
			?.default;
	}
</script>

<h1>{page.data.title}</h1>

<p>
	Badges sorted by ID. There are {badges.length} badges.
	<br />
	<i> Missing images for "Japanese Tournament", "Second Anniversary", and all BFA. </i>
</p>

<ServerConfigVersionSelect
	versions={data.serverConfig.versions}
	selectedVersionId={data.serverConfig.selectedVersion?.id ?? null}
	latestVersionId={data.serverConfig.latestVersion?.id ?? null}
/>

<table>
	{#each badges as badge}
		<tbody>
			<tr>
				<td>
					<img
						src={getImage(badge.id.toString())}
						alt="Badge."
						height="256"
						width="256"
						loading="lazy"
					/>
				</td>
				<td>
					<h3 class="mt-0">
						{badge.nameTextEn || badge.name}
						{#if badge.changeType === 'added'}
							<Badge class="ml-2">Added</Badge>
						{:else if badge.changeType === 'modified'}
							<Badge variant="secondary" class="ml-2">Modified</Badge>
						{/if}
					</h3>
					<p>
						{badge.descriptionTextEn}
						{#if badge.nameTextEn !== badge.name && badge.nameTextEn.length}({badge.name}){/if}
					</p>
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
