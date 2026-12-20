<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import * as Select from '#lib/components/ui/select/index.ts';
	import FieldDiffTable from '#lib/components/FieldDiffTable.svelte';
	import ServerConfigVersionSelect from '#lib/components/ServerConfigVersionSelect.svelte';
	import { formatDate, timeAgo } from '#lib/shared.ts';

	let { data } = $props();

	let versionDateById = $derived(
		new Map(data.serverConfig.versions.map((v) => [v.id, new Date(v.firstSeenAt)])),
	);

	let searchQuery = $state('');
	let viewMode = $state<'fields' | 'json'>('fields');
	let copied = $state(false);
	let browseSortKey = $state<'key' | 'name' | 'lastChanged'>('key');
	let browseSortDir = $state<'asc' | 'desc'>('asc');
	let fieldSortKey = $state<'field' | 'value'>('field');
	let fieldSortDir = $state<'asc' | 'desc'>('asc');
	let visibleLimit = $state(100);

	$effect(() => {
		data.selectedType;
		data.serverConfig.selectedVersion?.id;
		searchQuery;
		visibleLimit = 100;
	});

	function toggleBrowseSort(col: 'key' | 'name' | 'lastChanged') {
		if (browseSortKey === col) {
			browseSortDir = browseSortDir === 'asc' ? 'desc' : 'asc';
		} else {
			browseSortKey = col;
			browseSortDir = col === 'lastChanged' ? 'desc' : 'asc';
		}
	}

	function toggleFieldSort(col: 'field' | 'value') {
		if (fieldSortKey === col) {
			fieldSortDir = fieldSortDir === 'asc' ? 'desc' : 'asc';
		} else {
			fieldSortKey = col;
			fieldSortDir = 'asc';
		}
	}

	function sortIndicator(active: boolean, dir: 'asc' | 'desc'): string {
		if (!active) return '';
		return dir === 'asc' ? ' ▲' : ' ▼';
	}

	function buildUrl(updates: { type?: string; key?: string | null; v?: number | null }) {
		const params = new URLSearchParams();
		const nextType = updates.type !== undefined ? updates.type : data.selectedType;
		const nextKey = updates.key !== undefined ? updates.key : data.selectedKey;
		const nextV =
			updates.v !== undefined ? updates.v : (data.serverConfig.selectedVersion?.id ?? null);

		if (nextType) params.set('type', nextType);
		if (nextKey) params.set('key', nextKey);
		if (nextV !== null && nextV !== data.serverConfig.latestVersion?.id) {
			params.set('v', String(nextV));
		}

		return params.size > 0
			? `/server-config/explorer?${params.toString()}`
			: '/server-config/explorer';
	}

	function handleTypeChange(newType: string) {
		searchQuery = '';
		goto(buildUrl({ type: newType, key: null }));
	}

	function formatTypeLabel(entityType: string): string {
		const count = data.entityCounts[entityType];
		return count !== undefined ? `${entityType} (${count.toLocaleString()})` : entityType;
	}

	function getDisplayName(obj: Record<string, unknown> | null): string | null {
		if (!obj) return null;
		const nameText = obj.NameText as { En?: unknown } | undefined;
		if (nameText && typeof nameText.En === 'string' && nameText.En.length > 0) {
			return nameText.En;
		}
		if (typeof obj.Name === 'string' && obj.Name.length > 0) {
			return obj.Name;
		}
		return null;
	}

	function getComplexSummary(val: unknown): string {
		if (Array.isArray(val)) return `${val.length} items`;
		if (val && typeof val === 'object') return `${Object.keys(val).length} keys`;
		return '';
	}

	async function copyJson(obj: Record<string, unknown>) {
		try {
			await navigator.clipboard.writeText(JSON.stringify(obj, null, 2));
			copied = true;
			setTimeout(() => {
				copied = false;
			}, 1500);
		} catch {
			// Ignore clipboard permission failures.
		}
	}

	let showValueColumn = $derived(
		data.summaries.length > 0 &&
			data.summaries.every((item) => !item.displayName || item.displayName === item.entityKey) &&
			data.summaries.some((item) => item.displayValue.length > 0),
	);

	let filteredSummaries = $derived.by(() => {
		const q = searchQuery.trim().toLowerCase();
		const list = q
			? data.summaries.filter((item) => {
					const secondCol = showValueColumn ? item.displayValue : item.displayName;
					return item.entityKey.toLowerCase().includes(q) || secondCol.toLowerCase().includes(q);
				})
			: [...data.summaries];

		const dir = browseSortDir === 'asc' ? 1 : -1;
		return list.sort((a, b) => {
			let cmp = 0;
			if (browseSortKey === 'lastChanged') {
				cmp = a.validFromVersion - b.validFromVersion;
			} else if (browseSortKey === 'name') {
				const valA = showValueColumn ? a.displayValue : a.displayName;
				const valB = showValueColumn ? b.displayValue : b.displayName;
				cmp = valA.localeCompare(valB, undefined, {
					numeric: true,
					sensitivity: 'base',
				});
			} else {
				cmp = a.entityKey.localeCompare(b.entityKey, undefined, {
					numeric: true,
					sensitivity: 'base',
				});
			}
			if (cmp !== 0) return cmp * dir;
			return a.entityKey.localeCompare(b.entityKey, undefined, {
				numeric: true,
				sensitivity: 'base',
			});
		});
	});

	let visibleSummaries = $derived(filteredSummaries.slice(0, visibleLimit));

	let activeData = $derived(data.entityDetail?.activeRevision?.data ?? null);
	let latestDisplayName = $derived(
		getDisplayName(activeData ?? data.entityDetail?.revisions[0]?.data ?? null),
	);

	let scalarFields = $derived.by(() => {
		if (!activeData) return [];
		const entries = Object.entries(activeData).filter(
			([, val]) => val === null || typeof val !== 'object',
		);
		const dir = fieldSortDir === 'asc' ? 1 : -1;
		return entries.sort(([keyA, valA], [keyB, valB]) => {
			if (fieldSortKey === 'value') {
				const strA = valA === null ? 'null' : String(valA);
				const strB = valB === null ? 'null' : String(valB);
				const cmp = strA.localeCompare(strB, undefined, {
					numeric: true,
					sensitivity: 'base',
				});
				if (cmp !== 0) return cmp * dir;
			}
			return (
				keyA.localeCompare(keyB, undefined, {
					numeric: true,
					sensitivity: 'base',
				}) * (fieldSortKey === 'field' ? dir : 1)
			);
		});
	});

	let complexFields = $derived.by(() => {
		if (!activeData) return [];
		return Object.entries(activeData).filter(([, val]) => val !== null && typeof val === 'object');
	});
</script>

<h1>{page.data.title}</h1>

<ServerConfigVersionSelect
	versions={data.serverConfig.versions}
	selectedVersionId={data.serverConfig.selectedVersion?.id ?? null}
	latestVersionId={data.serverConfig.latestVersion?.id ?? null}
/>

<div class="my-4">
	{#if data.serverConfig.selectedVersion}
		<div class="my-4 flex flex-wrap items-center gap-3">
			<span class="text-sm font-medium">Entity Type:</span>
			<Select.Root type="single" value={data.selectedType} onValueChange={handleTypeChange}>
				<Select.Trigger class="min-w-64">
					{data.selectedType ? formatTypeLabel(data.selectedType) : 'Select entity type'}
				</Select.Trigger>
				<Select.Content>
					<Select.Group>
						{#each data.availableEntityTypes as entityType}
							<Select.Item value={entityType} label={formatTypeLabel(entityType)}>
								{formatTypeLabel(entityType)}
							</Select.Item>
						{/each}
					</Select.Group>
				</Select.Content>
			</Select.Root>

			<Button variant="outline" size="sm" href="/server-config">Version History</Button>
			<Button variant="outline" size="sm" href="/server-config/compare">Compare Versions</Button>
		</div>

		{#if !data.selectedKey}
			<div class="my-4 flex flex-wrap items-center gap-3">
				<Input
					type="text"
					bind:value={searchQuery}
					placeholder={showValueColumn ? 'Filter by key or value...' : 'Filter by key or name...'}
					class="max-w-sm"
				/>
				<span class="text-sm text-muted-foreground">
					Showing {visibleSummaries.length.toLocaleString()} of {filteredSummaries.length.toLocaleString()}
					{#if filteredSummaries.length !== data.summaries.length}
						({data.summaries.length.toLocaleString()} total)
					{:else}
						items
					{/if}
				</span>
			</div>

			{#if filteredSummaries.length === 0}
				<p class="text-sm text-muted-foreground">No matching entities found.</p>
			{:else}
				<div class="overflow-x-auto">
					<table class="w-full text-sm">
						<thead>
							<tr>
								<th>
									<button
										type="button"
										class="cursor-pointer font-semibold hover:underline"
										onclick={() => toggleBrowseSort('key')}
									>
										Key{sortIndicator(browseSortKey === 'key', browseSortDir)}
									</button>
								</th>
								<th>
									<button
										type="button"
										class="cursor-pointer font-semibold hover:underline"
										onclick={() => toggleBrowseSort('name')}
									>
										{showValueColumn ? 'Value' : 'Name'}{sortIndicator(
											browseSortKey === 'name',
											browseSortDir,
										)}
									</button>
								</th>
								<th>
									<button
										type="button"
										class="cursor-pointer font-semibold hover:underline"
										onclick={() => toggleBrowseSort('lastChanged')}
									>
										Last Changed{sortIndicator(browseSortKey === 'lastChanged', browseSortDir)}
									</button>
								</th>
								<th>Action</th>
							</tr>
						</thead>
						<tbody>
							{#each visibleSummaries as item (item.entityKey)}
								{@const changedDate = versionDateById.get(item.validFromVersion)}
								<tr>
									<td class="font-mono">{item.entityKey}</td>
									<td class={showValueColumn ? 'font-mono' : ''}>
										{(showValueColumn ? item.displayValue : item.displayName) || '—'}
									</td>
									<td
										class="whitespace-nowrap text-muted-foreground"
										title={changedDate ? formatDate(changedDate) : undefined}
									>
										v{item.validFromVersion}{#if changedDate}&nbsp;({timeAgo(changedDate)}){/if}
									</td>
									<td>
										<Button variant="outline" size="sm" href={buildUrl({ key: item.entityKey })}>
											Inspect
										</Button>
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>

				{#if filteredSummaries.length > visibleLimit}
					<div class="mt-4 flex flex-wrap items-center gap-2">
						<Button variant="outline" size="sm" onclick={() => (visibleLimit += 100)}>
							Show 100 more ({(filteredSummaries.length - visibleLimit).toLocaleString()} remaining)
						</Button>
						<Button
							variant="outline"
							size="sm"
							onclick={() => (visibleLimit = filteredSummaries.length)}
						>
							Show all ({filteredSummaries.length.toLocaleString()})
						</Button>
					</div>
				{/if}
			{/if}
		{:else}
			<div class="my-4 flex flex-wrap items-center gap-3">
				<Button variant="outline" size="sm" href={buildUrl({ key: null })}>
					Back to {data.selectedType} list
				</Button>
				<h2 class="my-0 font-mono text-xl font-semibold">
					{data.selectedType}.{data.selectedKey}{#if latestDisplayName}&nbsp;<span
							class="font-sans"
						>
							({latestDisplayName})
						</span>
					{/if}
				</h2>

				{#if data.entityDetail?.activeRevision}
					<Badge>Active in v{data.serverConfig.selectedVersion.id}</Badge>
				{:else}
					<Badge variant="destructive">
						Not present in v{data.serverConfig.selectedVersion.id}
					</Badge>
				{/if}
			</div>

			{#if activeData}
				<div class="my-4 flex flex-wrap items-center gap-2">
					<Button
						variant={viewMode === 'fields' ? 'default' : 'outline'}
						size="sm"
						onclick={() => (viewMode = 'fields')}
					>
						Fields
					</Button>
					<Button
						variant={viewMode === 'json' ? 'default' : 'outline'}
						size="sm"
						onclick={() => (viewMode = 'json')}
					>
						Raw JSON
					</Button>
					<Button variant="outline" size="sm" onclick={() => copyJson(activeData)}>
						{copied ? 'Copied!' : 'Copy JSON'}
					</Button>
				</div>

				{#if viewMode === 'fields'}
					<Card.Root class="p-4">
						{#if scalarFields.length > 0}
							<div class="overflow-x-auto">
								<table class="w-full text-sm">
									<thead>
										<tr>
											<th>
												<button
													type="button"
													class="cursor-pointer font-semibold hover:underline"
													onclick={() => toggleFieldSort('field')}
												>
													Field{sortIndicator(fieldSortKey === 'field', fieldSortDir)}
												</button>
											</th>
											<th>
												<button
													type="button"
													class="cursor-pointer font-semibold hover:underline"
													onclick={() => toggleFieldSort('value')}
												>
													Value{sortIndicator(fieldSortKey === 'value', fieldSortDir)}
												</button>
											</th>
										</tr>
									</thead>
									<tbody>
										{#each scalarFields as [fieldKey, fieldValue]}
											<tr>
												<td class="font-mono font-medium">{fieldKey}</td>
												<td class="font-mono break-all">
													{fieldValue === null ? 'null' : String(fieldValue)}
												</td>
											</tr>
										{/each}
									</tbody>
								</table>
							</div>
						{/if}

						{#if complexFields.length > 0}
							<div class="mt-4 space-y-2">
								{#each complexFields as [fieldKey, fieldValue]}
									<details class="rounded border p-2">
										<summary class="cursor-pointer font-mono text-sm font-medium">
											{fieldKey}
											<span class="ml-1 text-xs font-normal text-muted-foreground">
												({getComplexSummary(fieldValue)})
											</span>
										</summary>
										<pre class="mt-2 overflow-x-auto rounded bg-muted p-2 text-xs">{JSON.stringify(
												fieldValue,
												null,
												2,
											)}</pre>
									</details>
								{/each}
							</div>
						{/if}
					</Card.Root>
				{:else}
					<Card.Root class="p-4">
						<pre class="overflow-x-auto rounded bg-muted p-3 text-xs">{JSON.stringify(
								activeData,
								null,
								2,
							)}</pre>
					</Card.Root>
				{/if}
			{:else}
				<Card.Root class="p-4">
					<p class="text-sm text-muted-foreground">
						This entity does not exist in v{data.serverConfig.selectedVersion.id} (it may have been added
						in a later version or removed in an earlier version). Check the revision history below to
						inspect it at an active version.
					</p>
				</Card.Root>
			{/if}

			<h3 class="mt-8 mb-3">
				Revision History ({data.entityDetail?.revisions.length ?? 0})
			</h3>

			{#if !data.entityDetail || data.entityDetail.revisions.length === 0}
				<p class="text-sm text-muted-foreground">No revisions found for this entity.</p>
			{:else}
				<div class="space-y-3">
					{#each data.entityDetail.revisions as rev (rev.id)}
						{@const isCurrentActive = data.entityDetail.activeRevision?.id === rev.id}
						{@const revDate = versionDateById.get(rev.validFromVersion)}
						<Card.Root class="p-4">
							<div class="flex flex-wrap items-center gap-2">
								<Badge variant={isCurrentActive ? 'default' : 'secondary'}>
									v{rev.validFromVersion} – {rev.validToVersion !== null
										? `v${rev.validToVersion}`
										: 'Latest'}
								</Badge>
								{#if isCurrentActive}
									<Badge variant="outline">Selected</Badge>
								{/if}
								{#if revDate}
									<span class="text-xs text-muted-foreground" title={formatDate(revDate)}>
										{formatDate(revDate, true)}
									</span>
								{/if}
								<Button
									variant="outline"
									size="sm"
									class="ml-auto"
									href={buildUrl({ v: rev.validFromVersion })}
								>
									View at v{rev.validFromVersion}
								</Button>
							</div>

							{#if rev.fieldDiffsFromPrevious.length > 0}
								<FieldDiffTable
									diffs={rev.fieldDiffsFromPrevious}
									oldLabel="Previous"
									newLabel={`New (v${rev.validFromVersion})`}
								/>
							{:else}
								<p class="mt-2 text-xs text-muted-foreground">Initial recorded state.</p>
							{/if}
						</Card.Root>
					{/each}
				</div>
			{/if}
		{/if}
	{/if}
</div>

<style>
	@reference 'tailwindcss';

	table {
		& thead th {
			text-align: left;
			border-bottom: 1px solid var(--color-goiyellow-header);
			padding: 0.3rem 0.5rem;
		}
		& tbody td {
			padding: 0.3rem 0.5rem;
		}
	}
</style>
