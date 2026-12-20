<script lang="ts">
	import { page } from '$app/state';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import ServerConfigVersionSelect from '#lib/components/ServerConfigVersionSelect.svelte';
	let { data } = $props();

	let addedCount = $derived(data.floatConstants.filter((row) => row.changeType === 'added').length);
	let modifiedCount = $derived(
		data.floatConstants.filter((row) => row.changeType === 'modified').length,
	);
	let removedCount = $derived(data.removedFloatConstants.length);
	let changeSummaryParts = $derived(
		[
			addedCount > 0 ? `${addedCount} added` : null,
			modifiedCount > 0 ? `${modifiedCount} modified` : null,
			removedCount > 0 ? `${removedCount} removed` : null,
		].filter((part): part is string => part !== null),
	);
</script>

<h1>{page.data.title}</h1>

<p>All constants that are floating.</p>

<ServerConfigVersionSelect
	versions={data.serverConfig.versions}
	selectedVersionId={data.serverConfig.selectedVersion?.id ?? null}
	latestVersionId={data.serverConfig.latestVersion?.id ?? null}
/>

{#if data.serverConfig.selectedVersion}
	<p class="mb-3 text-sm text-muted-foreground">
		{data.floatConstants.length.toLocaleString()} items
		{#if !data.isInitialVersion && changeSummaryParts.length > 0}
			— {changeSummaryParts.join(', ')} in this version
		{/if}
	</p>
{/if}

{#if data.floatConstants.length > 0}
	<table class="inline-table">
		<thead>
			<tr>
				<th>Key</th>
				<th>Value</th>
				<th>Changed</th>
			</tr>
		</thead>
		<tbody>
			{#each data.floatConstants as float}
				<tr>
					<td>{float.key}</td>
					<td class="text-right">{float.value.toFixed(2)}</td>
					<td>
						{#if float.changeType === 'added'}
							<Badge>Added</Badge>
						{:else if float.changeType === 'modified'}
							<Badge variant="secondary">Modified</Badge>
							{#if float.previousValue !== null}
								<span class="ml-1 text-xs text-muted-foreground">
									(was {float.previousValue.toFixed(2)})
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

{#if data.removedFloatConstants.length > 0}
	<h3 class="mt-6 mb-2">Removed in this version ({data.removedFloatConstants.length})</h3>
	<table class="inline-table">
		<thead>
			<tr>
				<th>Key</th>
				<th>Previous Value</th>
			</tr>
		</thead>
		<tbody>
			{#each data.removedFloatConstants as removed}
				<tr>
					<td>{removed.key}</td>
					<td class="text-right">
						{removed.previousValue !== null ? removed.previousValue.toFixed(2) : '—'}
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
{/if}

<style>
	@reference 'tailwindcss';
	table {
		& thead th {
			text-align: left;
			border-bottom: 1px solid var(--color-goiyellow-header);
		}
	}
</style>
