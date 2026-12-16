<script lang="ts">
	import { page } from '$app/state';
	import { Badge } from '$lib/components/ui/badge';
	import ServerConfigVersionSelect from '$lib/components/ServerConfigVersionSelect.svelte';
	let { data } = $props();

	let addedCount = $derived(data.text.filter((row) => row.changeType === 'added').length);
	let modifiedCount = $derived(data.text.filter((row) => row.changeType === 'modified').length);
	let removedCount = $derived(data.removedText.length);
	let changeSummaryParts = $derived(
		[
			addedCount > 0 ? `${addedCount} added` : null,
			modifiedCount > 0 ? `${modifiedCount} modified` : null,
			removedCount > 0 ? `${removedCount} removed` : null,
		].filter((part): part is string => part !== null),
	);
</script>

<h1>{page.data.title}</h1>

<p class="mt-4">All text strings.</p>

<ServerConfigVersionSelect
	versions={data.serverConfig.versions}
	selectedVersionId={data.serverConfig.selectedVersion?.id ?? null}
	latestVersionId={data.serverConfig.latestVersion?.id ?? null}
/>

{#if data.serverConfig.selectedVersion}
	<p class="text-muted-foreground mb-3 text-sm">
		{data.text.length.toLocaleString()} items
		{#if !data.serverConfig.isInitialVersion && changeSummaryParts.length > 0}
			— {changeSummaryParts.join(', ')} in this version
		{/if}
	</p>
{/if}

{#if data.text.length > 0}
	<table>
		<thead>
			<tr>
				<th>ID</th>
				<th>Key</th>
				<th>Value</th>
				<th>Changed</th>
			</tr>
		</thead>
		<tbody>
			{#each data.text as text}
				<tr>
					<td>{text.id}</td>
					<td>{text.key}</td>
					<td>{text.en}</td>
					<td>
						{#if text.changeType === 'added'}
							<Badge>Added</Badge>
						{:else if text.changeType === 'modified'}
							<Badge variant="secondary">Modified</Badge>
							{#if text.previousEn !== null}
								<span class="text-muted-foreground ml-1 text-xs">
									(was {text.previousEn})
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

{#if data.removedText.length > 0}
	<h3 class="mt-6 mb-2">Removed in this version ({data.removedText.length})</h3>
	<table>
		<thead>
			<tr>
				<th>ID</th>
				<th>Key</th>
				<th>Previous Value</th>
			</tr>
		</thead>
		<tbody>
			{#each data.removedText as removed}
				<tr>
					<td>{removed.id}</td>
					<td>{removed.key}</td>
					<td>{removed.previousEn ?? '—'}</td>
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
