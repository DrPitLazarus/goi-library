<script lang="ts">
	import { page } from '$app/state';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import ServerConfigVersionSelect from '#lib/components/ServerConfigVersionSelect.svelte';

	let { data } = $props();

	let titles = $derived(data.titles);
	let titlesClass = $derived(data.titlesClass);
	let pilotTitles = $derived(titlesClass.filter((item) => item.class === 'Pilot'));
	let gunnerTitles = $derived(titlesClass.filter((item) => item.class === 'Gunner'));
	let engineerTitles = $derived(titlesClass.filter((item) => item.class === 'Engineer'));
</script>

<h1>{page.data.title}</h1>

<p>
	Titles sorted by ID. There are {titles.length + titlesClass.length} titles, {titlesClass.length}
	are from classes and {titles.length} are from achievements.
</p>

<ServerConfigVersionSelect
	versions={data.serverConfig.versions}
	selectedVersionId={data.serverConfig.selectedVersion?.id ?? null}
	latestVersionId={data.serverConfig.latestVersion?.id ?? null}
/>

<h2>Class Titles</h2>
<p>These are earned by leveling specific classes. Each class has 15 titles.</p>

{#snippet classTitleTable(heading: string, rows: typeof titlesClass)}
	<h3>{heading}</h3>
	<table>
		{#each rows as item}
			<tbody>
				<tr>
					<th>
						<span>{item.title}</span>
					</th>
				</tr>
			</tbody>
		{/each}
	</table>
{/snippet}

{@render classTitleTable('Pilot', pilotTitles)}
{@render classTitleTable('Gunner', gunnerTitles)}
{@render classTitleTable('Engineer', engineerTitles)}

<h2>Achievement Titles</h2>

<table>
	{#each titles as item}
		<tbody>
			<tr>
				<th>
					<span>{item.titleTextEn}</span>
					{#if item.changeType === 'added'}
						<Badge class="ml-2">Added</Badge>
					{:else if item.changeType === 'modified'}
						<Badge variant="secondary" class="ml-2">Modified</Badge>
					{/if}
				</th>
				{#if item.titleTextEn !== item.name && item.name.length}
					<td>
						<span>{item.name}</span>
					</td>
				{/if}
			</tr>
		</tbody>
	{/each}
</table>

<style>
	table {
		& th {
			text-align: left;
		}
	}
</style>
