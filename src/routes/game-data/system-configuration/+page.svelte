<script lang="ts">
	import { page } from '$app/state';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import ServerConfigVersionSelect from '#lib/components/ServerConfigVersionSelect.svelte';
	import VersionChangeSummary from '#lib/components/VersionChangeSummary.svelte';
	let { data } = $props();

	let addedCount = $derived(
		data.systemConfiguration.filter((row) => row.changeType === 'added').length,
	);
	let modifiedCount = $derived(
		data.systemConfiguration.filter((row) => row.changeType === 'modified').length,
	);
	let removedCount = $derived(data.removedSystemConfiguration.length);
</script>

<h1>{page.data.title}</h1>

<p class="mt-4">All key value pairs for the system, I suppose.</p>

<ServerConfigVersionSelect
	versions={data.serverConfig.versions}
	selectedVersionId={data.serverConfig.selectedVersion?.id ?? null}
	latestVersionId={data.serverConfig.latestVersion?.id ?? null}
/>

<VersionChangeSummary
	show={Boolean(data.serverConfig.selectedVersion)}
	totalCount={data.systemConfiguration.length}
	{addedCount}
	{modifiedCount}
	{removedCount}
	isInitialVersion={data.serverConfig.isInitialVersion}
/>

{#if data.systemConfiguration.length > 0}
	<table>
		<thead>
			<tr>
				<th>Key</th>
				<th>Value</th>
				<th>Changed</th>
			</tr>
		</thead>
		<tbody>
			{#each data.systemConfiguration as config}
				<tr>
					<td>{config.key}</td>
					<td>{config.value}</td>
					<td>
						{#if config.changeType === 'added'}
							<Badge>Added</Badge>
						{:else if config.changeType === 'modified'}
							<Badge variant="secondary">Modified</Badge>
							{#if config.previousValue !== null}
								<span class="ml-1 text-xs text-muted-foreground">
									(was {config.previousValue})
								</span>
							{/if}
						{:else}
							<span class="text-muted-foreground">—</span>
						{/if}
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
{/if}

{#if data.removedSystemConfiguration.length > 0}
	<h3 class="mt-6 mb-2">Removed in this version ({data.removedSystemConfiguration.length})</h3>
	<table>
		<thead>
			<tr>
				<th>Key</th>
				<th>Previous Value</th>
			</tr>
		</thead>
		<tbody>
			{#each data.removedSystemConfiguration as removed}
				<tr>
					<td>{removed.key}</td>
					<td>{removed.previousValue ?? '—'}</td>
				</tr>
			{/each}
		</tbody>
	</table>
{/if}

<style>
	table {
		& th {
			text-align: left;
			border-bottom: 1px solid var(--color-goiyellow-header);
		}
	}
</style>
