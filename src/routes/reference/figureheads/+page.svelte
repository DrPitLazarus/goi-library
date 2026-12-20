<script lang="ts">
	import { page } from '$app/state';
	import { Badge } from '#lib/components/ui/badge/index.ts';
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

<table>
	{#each figureheads as figurehead}
		<tbody>
			<tr>
				<td>
					<img
						src={getImage(figurehead.id.toString())}
						alt="Figurehead."
						height="256"
						width="256"
						loading="lazy"
					/>
				</td>
				<td>
					<h3 class="mt-0">
						{figurehead.name}
						{#if figurehead.changeType === 'added'}
							<Badge class="ml-2">Added</Badge>
						{:else if figurehead.changeType === 'modified'}
							<Badge variant="secondary" class="ml-2">Modified</Badge>
						{/if}
					</h3>
					<p>{figurehead.descriptionTextEn}</p>
				</td>
			</tr>
		</tbody>
	{/each}
</table>

<style>
	table img {
		min-width: 175px;
	}
</style>
