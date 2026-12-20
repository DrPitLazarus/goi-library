<script lang="ts">
	import { page } from '$app/state';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import ServerConfigVersionSelect from '#lib/components/ServerConfigVersionSelect.svelte';
	import VersionChangeSummary from '#lib/components/VersionChangeSummary.svelte';
	let { data } = $props();

	let addedCount = $derived(
		data.difficultyLevels.filter((row) => row.changeType === 'added').length,
	);
	let modifiedCount = $derived(
		data.difficultyLevels.filter((row) => row.changeType === 'modified').length,
	);
	let removedCount = $derived(data.removedDifficultyLevels.length);
</script>

<h1>{page.data.title}</h1>

<p>All difficulty levels for PvE.</p>

<ServerConfigVersionSelect
	versions={data.serverConfig.versions}
	selectedVersionId={data.serverConfig.selectedVersion?.id ?? null}
	latestVersionId={data.serverConfig.latestVersion?.id ?? null}
/>

<VersionChangeSummary
	show={Boolean(data.serverConfig.selectedVersion)}
	totalCount={data.difficultyLevels.length}
	{addedCount}
	{modifiedCount}
	{removedCount}
	isInitialVersion={data.serverConfig.isInitialVersion}
/>

{#if data.difficultyLevels.length > 0}
	{#each data.difficultyLevels as level}
		<div class="mb-4">
			<table class="inline-table">
				<thead>
					<tr>
						<th colspan="2">
							<h3 class="inline">{level.name}</h3>
							{#if level.changeType === 'added'}
								<Badge class="ml-2">Added</Badge>
							{:else if level.changeType === 'modified'}
								<Badge variant="secondary" class="ml-2">Modified</Badge>
							{/if}
						</th>
					</tr>
				</thead>
				<tbody>
					<tr>
						<td>World Score Modifier</td>
						<td class="text-right">{level.worldScoreModifier.toFixed(2)}</td>
					</tr>
					<tr>
						<td>Enemy Budget Scale</td>
						<td class="text-right">{level.enemyBudgetScale}</td>
					</tr>
					<tr>
						<td>Level Range</td>
						<td class="text-right">{level.levelLowerBound}-{level.levelUpperBound}</td>
					</tr>
				</tbody>
			</table>
			<table class="inline-table">
				<thead>
					<tr>
						<th>Team</th>
						<th>AffectsUnits</th>
						<th>Effect</th>
						<th>Strength</th>
					</tr>
				</thead>
				<tbody>
					{#each data.difficultyLevelsModifiers.filter((value) => value.difficultyLevelId === level.id) as modifier}
						<tr>
							<td>{modifier.team}</td>
							<td>{modifier.affectsUnits}</td>
							<td>{modifier.effect}</td>
							<td class="text-right">{modifier.strength.toFixed(2)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/each}
{/if}

{#if data.removedDifficultyLevels.length > 0}
	<h3 class="mt-6 mb-2">Removed in this version ({data.removedDifficultyLevels.length})</h3>
	<ul class="ml-6 list-disc">
		{#each data.removedDifficultyLevels as removed}
			<li>{removed.name} (ID {removed.id})</li>
		{/each}
	</ul>
{/if}

<style>
	table {
		& thead th {
			text-align: left;
			border-bottom: 1px solid var(--color-goiyellow-header);
		}
	}
</style>
