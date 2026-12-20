<script lang="ts">
	import { page } from '$app/state';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import SafeFormattedText from '#lib/components/SafeFormattedText.svelte';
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

<table>
	{#each themes as theme}
		<tbody>
			<tr>
				<td>
					<img
						src={getImage(theme.id.toString())}
						alt="Theme."
						height="256"
						width="256"
						loading="lazy"
					/>
				</td>
				<td>
					<h3 class="mt-0">
						{theme.name}
						{#if theme.changeType === 'added'}
							<Badge class="ml-2">Added</Badge>
						{:else if theme.changeType === 'modified'}
							<Badge variant="secondary" class="ml-2">Modified</Badge>
						{/if}
					</h3>
					<p><SafeFormattedText text={theme.descriptionTextEn} /></p>
				</td>
			</tr>
		</tbody>
	{/each}
</table>

<style>
	table {
		& img {
			min-width: 175px;
		}
	}
</style>
