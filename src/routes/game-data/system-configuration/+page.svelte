<script lang="ts">
	import { page } from '$app/state';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import ServerConfigVersionSelect from '#lib/components/ServerConfigVersionSelect.svelte';
	let { data } = $props();

	let addedCount = $derived(
		data.systemConfiguration.filter((row) => row.changeType === 'added').length,
	);
	let modifiedCount = $derived(
		data.systemConfiguration.filter((row) => row.changeType === 'modified').length,
	);
	let removedCount = $derived(data.removedSystemConfiguration.length);
	let changeSummaryParts = $derived(
		[
			addedCount > 0 ? `${addedCount} added` : null,
			modifiedCount > 0 ? `${modifiedCount} modified` : null,
			removedCount > 0 ? `${removedCount} removed` : null,
		].filter((part): part is string => part !== null),
	);
</script>

<h1>{page.data.title}</h1>

<p class="mt-4">All key value pairs for the system, I suppose.</p>

<ServerConfigVersionSelect
	versions={data.serverConfig.versions}
	selectedVersionId={data.serverConfig.selectedVersion?.id ?? null}
	latestVersionId={data.serverConfig.latestVersion?.id ?? null}
/>

{#if data.serverConfig.selectedVersion}
	<p class="mb-3 text-sm text-muted-foreground">
		{data.systemConfiguration.length.toLocaleString()} items
		{#if !data.serverConfig.isInitialVersion && changeSummaryParts.length > 0}
			— {changeSummaryParts.join(', ')} in this version
		{/if}
	</p>
{/if}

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
	@reference 'tailwindcss';

	table {
		& th {
			text-align: left;
			border-bottom: 1px solid var(--color-goiyellow-header);
		}
	}
</style>
