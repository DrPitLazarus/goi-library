<script lang="ts">
	import { page } from '$app/state';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import ServerConfigVersionSelect from '#lib/components/ServerConfigVersionSelect.svelte';
	let { data } = $props();

	let searchQuery = $state('');
	let changedOnly = $state(false);
	let visibleLimit = $state(100);

	$effect(() => {
		data.serverConfig.selectedVersion?.id;
		searchQuery;
		changedOnly;
		visibleLimit = 100;
	});

	$effect(() => {
		if (data.serverConfig.isInitialVersion) {
			changedOnly = false;
		}
	});

	let addedCount = $derived(data.text.filter((row) => row.changeType === 'added').length);
	let modifiedCount = $derived(data.text.filter((row) => row.changeType === 'modified').length);
	let removedCount = $derived(data.removedText.length);
	let hasChanges = $derived(!data.serverConfig.isInitialVersion && addedCount + modifiedCount > 0);
	let changeSummaryParts = $derived(
		[
			addedCount > 0 ? `${addedCount} added` : null,
			modifiedCount > 0 ? `${modifiedCount} modified` : null,
			removedCount > 0 ? `${removedCount} removed` : null,
		].filter((part): part is string => part !== null),
	);

	let filteredText = $derived.by(() => {
		const q = searchQuery.trim().toLowerCase();
		return data.text.filter((row) => {
			if (changedOnly && row.changeType === null) return false;
			if (!q) return true;
			return (
				String(row.id).includes(q) ||
				row.key.toLowerCase().includes(q) ||
				row.en.toLowerCase().includes(q)
			);
		});
	});

	let visibleText = $derived(filteredText.slice(0, visibleLimit));
</script>

<h1>{page.data.title}</h1>

<p class="mt-4">All text strings.</p>

<ServerConfigVersionSelect
	versions={data.serverConfig.versions}
	selectedVersionId={data.serverConfig.selectedVersion?.id ?? null}
	latestVersionId={data.serverConfig.latestVersion?.id ?? null}
/>

{#if data.serverConfig.selectedVersion}
	<p class="mb-3 text-sm text-muted-foreground">
		{data.text.length.toLocaleString()} items
		{#if !data.serverConfig.isInitialVersion && changeSummaryParts.length > 0}
			— {changeSummaryParts.join(', ')} in this version
		{/if}
	</p>
{/if}

{#if data.text.length > 0}
	<div class="my-4 flex flex-wrap items-center gap-3">
		<Input
			type="text"
			bind:value={searchQuery}
			placeholder="Filter by ID, key, or text..."
			class="max-w-sm"
		/>
		{#if hasChanges}
			<Button
				variant={changedOnly ? 'default' : 'outline'}
				size="sm"
				onclick={() => (changedOnly = !changedOnly)}
			>
				Only changed ({(addedCount + modifiedCount).toLocaleString()})
			</Button>
		{/if}
		<span class="text-sm text-muted-foreground">
			Showing {visibleText.length.toLocaleString()} of {filteredText.length.toLocaleString()}
			{#if filteredText.length !== data.text.length}
				({data.text.length.toLocaleString()} total)
			{/if}
		</span>
	</div>

	{#if filteredText.length === 0}
		<p class="text-sm text-muted-foreground">No matching text strings found.</p>
	{:else}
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
				{#each visibleText as text (text.id)}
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
									<span class="ml-1 text-xs text-muted-foreground">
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

		{#if filteredText.length > visibleLimit}
			<div class="mt-4 flex flex-wrap items-center gap-2">
				<Button variant="outline" size="sm" onclick={() => (visibleLimit += 100)}>
					Show 100 more ({(filteredText.length - visibleLimit).toLocaleString()} remaining)
				</Button>
				<Button variant="outline" size="sm" onclick={() => (visibleLimit = filteredText.length)}>
					Show all ({filteredText.length.toLocaleString()})
				</Button>
			</div>
		{/if}
	{/if}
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
