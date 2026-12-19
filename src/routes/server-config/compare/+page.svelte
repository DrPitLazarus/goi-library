<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { Input } from '$lib/components/ui/input';
	import * as Select from '$lib/components/ui/select';
	import FieldDiffTable from '$lib/components/FieldDiffTable.svelte';
	import { formatDate } from '$lib/shared';

	let { data } = $props();

	let selectedType = $derived(data.entityTypeFilter);
	let changeTypeFilter = $derived<'all' | 'added' | 'modified' | 'removed'>(data.changeTypeFilter);
	let searchQuery = $derived(data.searchFilter);
	let diffs = $derived(data.diffs);
	let totalFilteredCount = $derived(data.totalFilteredCount);

	let loadingMore = $state(false);
	let fetchError = $state<string | null>(null);

	let activeController: AbortController | null = null;
	let searchDebounceTimer: ReturnType<typeof setTimeout> | null = null;

	function buildCurrentUrl(updates?: {
		from?: number | null;
		to?: number | null;
		type?: string;
		changeType?: 'all' | 'added' | 'modified' | 'removed';
		q?: string;
	}): string {
		const params = new URLSearchParams(page.url.searchParams);

		if (updates?.from !== undefined) {
			if (updates.from === null) params.delete('from');
			else params.set('from', String(updates.from));
		}
		if (updates?.to !== undefined) {
			if (updates.to === null) params.delete('to');
			else params.set('to', String(updates.to));
		}

		const nextType = updates?.type !== undefined ? updates.type : selectedType;
		if (!nextType || nextType === 'ALL') params.delete('type');
		else params.set('type', nextType);

		const nextChangeType =
			updates?.changeType !== undefined ? updates.changeType : changeTypeFilter;
		if (!nextChangeType || nextChangeType === 'all') params.delete('changeType');
		else params.set('changeType', nextChangeType);

		const nextQ = (updates?.q !== undefined ? updates.q : searchQuery).trim();
		if (!nextQ) params.delete('q');
		else params.set('q', nextQ);

		return params.size > 0 ? `${page.url.pathname}?${params.toString()}` : page.url.pathname;
	}

	$effect(() => {
		data.fromId;
		data.toId;
		data.entityTypeFilter;
		data.changeTypeFilter;
		data.searchFilter;
		activeController?.abort();
		activeController = null;
		loadingMore = false;
		fetchError = null;
	});

	$effect(() => {
		data.fromId;
		data.toId;
		return () => {
			activeController?.abort();
			if (searchDebounceTimer) {
				clearTimeout(searchDebounceTimer);
				searchDebounceTimer = null;
			}
		};
	});

	async function fetchMoreDiffs(limit: number) {
		if (data.fromId === null || data.toId === null || data.fromId === data.toId) {
			return;
		}

		activeController?.abort();
		const controller = new AbortController();
		activeController = controller;

		fetchError = null;
		loadingMore = true;

		try {
			const params = new URLSearchParams({
				from: String(data.fromId),
				to: String(data.toId),
				changeType: changeTypeFilter,
				offset: String(diffs.length),
				limit: String(limit),
				includeSummary: 'false',
			});
			if (selectedType) params.set('type', selectedType);
			const trimmedQuery = searchQuery.trim();
			if (trimmedQuery) params.set('q', trimmedQuery);

			const res = await fetch(`/api/server-config/compare?${params.toString()}`, {
				signal: controller.signal,
			});
			if (!res.ok) {
				throw new Error(`Failed to load diffs (HTTP ${res.status})`);
			}
			const payload = (await res.json()) as {
				diffs: typeof data.diffs;
				totalFilteredCount: number;
			};
			if (controller.signal.aborted) return;

			diffs = [...diffs, ...payload.diffs];
			totalFilteredCount = payload.totalFilteredCount;
		} catch (err) {
			if (err instanceof DOMException && err.name === 'AbortError') return;
			fetchError = err instanceof Error ? err.message : 'Failed to load diffs.';
		} finally {
			if (activeController === controller) {
				activeController = null;
				loadingMore = false;
			}
		}
	}

	function setChangeTypeFilter(next: 'all' | 'added' | 'modified' | 'removed') {
		if (changeTypeFilter === next) return;
		changeTypeFilter = next;
		void goto(buildCurrentUrl({ changeType: next }), {
			replaceState: true,
			keepFocus: true,
			noScroll: true,
		});
	}

	function setSelectedType(nextType: string) {
		const normalized = !nextType || nextType === 'ALL' ? '' : nextType;
		if (selectedType === normalized) return;
		selectedType = normalized;
		void goto(buildCurrentUrl({ type: normalized }), {
			replaceState: true,
			keepFocus: true,
			noScroll: true,
		});
	}

	function handleSearchInput() {
		if (searchDebounceTimer) {
			clearTimeout(searchDebounceTimer);
		}
		searchDebounceTimer = setTimeout(() => {
			searchDebounceTimer = null;
			void goto(buildCurrentUrl({ q: searchQuery }), {
				replaceState: true,
				keepFocus: true,
				noScroll: true,
			});
		}, 200);
	}

	function formatVersionLabel(id: number | null): string {
		if (id === null) return 'Select version';
		const v = data.versions.find((item) => item.id === id);
		if (!v) return `v${id}`;
		const parts = [`v${v.id}`];
		if (v.label) parts.push(`— ${v.label}`);
		parts.push(`(${formatDate(new Date(v.firstSeenAt), true)})`);
		return parts.join(' ');
	}

	function navigateWithParams(updates: {
		from?: number | null;
		to?: number | null;
		type?: string;
	}) {
		goto(buildCurrentUrl(updates));
	}

	let summaryTotals = $derived.by(() => {
		if (selectedType) {
			const c = data.summary[selectedType];
			return c ? { ...c } : { added: 0, modified: 0, removed: 0 };
		}
		let added = 0;
		let modified = 0;
		let removed = 0;
		for (const c of Object.values(data.summary)) {
			added += c.added;
			modified += c.modified;
			removed += c.removed;
		}
		return { added, modified, removed };
	});

	let typeTotalCount = $derived(
		summaryTotals.added + summaryTotals.modified + summaryTotals.removed,
	);

	let summaryEntries = $derived(
		Object.entries(data.summary).sort((a, b) => a[0].localeCompare(b[0])),
	);

	function buildExplorerUrl(entityType: string, entityKey: string, changeType: string): string {
		const targetVersionId = changeType === 'removed' ? data.fromId : data.toId;
		const params = new URLSearchParams({
			type: entityType,
			key: entityKey,
		});
		if (targetVersionId !== null) {
			params.set('v', String(targetVersionId));
		}
		return `/server-config/explorer?${params.toString()}`;
	}
</script>

<h1>{page.data.title}</h1>

<div class="my-4">
	{#if data.versions.length === 0}
		<p class="text-muted-foreground mt-4">No server config versions available to compare.</p>
	{:else}
		<div class="my-4 flex flex-wrap items-center gap-3">
			<div class="flex items-center gap-2">
				<span class="text-sm font-medium">From:</span>
				<Select.Root
					type="single"
					value={data.fromId !== null ? String(data.fromId) : ''}
					onValueChange={(val) => navigateWithParams({ from: Number(val) })}
				>
					<Select.Trigger class="min-w-56">
						{formatVersionLabel(data.fromId)}
					</Select.Trigger>
					<Select.Content>
						<Select.Group>
							{#each data.versions as version (version.id)}
								<Select.Item value={String(version.id)} label={formatVersionLabel(version.id)}>
									{formatVersionLabel(version.id)}
								</Select.Item>
							{/each}
						</Select.Group>
					</Select.Content>
				</Select.Root>
			</div>

			<Button
				variant="outline"
				size="sm"
				onclick={() => navigateWithParams({ from: data.toId, to: data.fromId })}
			>
				Swap
			</Button>

			<div class="flex items-center gap-2">
				<span class="text-sm font-medium">To:</span>
				<Select.Root
					type="single"
					value={data.toId !== null ? String(data.toId) : ''}
					onValueChange={(val) => navigateWithParams({ to: Number(val) })}
				>
					<Select.Trigger class="min-w-56">
						{formatVersionLabel(data.toId)}
					</Select.Trigger>
					<Select.Content>
						<Select.Group>
							{#each data.versions as version (version.id)}
								<Select.Item value={String(version.id)} label={formatVersionLabel(version.id)}>
									{formatVersionLabel(version.id)}
								</Select.Item>
							{/each}
						</Select.Group>
					</Select.Content>
				</Select.Root>
			</div>

			<div class="flex items-center gap-2">
				<span class="text-sm font-medium">Type:</span>
				<Select.Root type="single" value={selectedType || 'ALL'} onValueChange={setSelectedType}>
					<Select.Trigger class="min-w-48">
						{selectedType || 'All entity types'}
					</Select.Trigger>
					<Select.Content>
						<Select.Group>
							<Select.Item value="ALL" label="All entity types">All entity types</Select.Item>
							{#each data.entityTypes as entityType}
								<Select.Item value={entityType} label={entityType}>
									{entityType}
								</Select.Item>
							{/each}
						</Select.Group>
					</Select.Content>
				</Select.Root>
			</div>
		</div>

		<div class="my-4 flex flex-wrap items-center gap-2">
			<Button
				variant={changeTypeFilter === 'all' ? 'default' : 'outline'}
				size="sm"
				onclick={() => setChangeTypeFilter('all')}
			>
				All ({typeTotalCount.toLocaleString()})
			</Button>
			<Button
				variant={changeTypeFilter === 'added' ? 'default' : 'outline'}
				size="sm"
				onclick={() => setChangeTypeFilter('added')}
			>
				Added ({summaryTotals.added.toLocaleString()})
			</Button>
			<Button
				variant={changeTypeFilter === 'modified' ? 'default' : 'outline'}
				size="sm"
				onclick={() => setChangeTypeFilter('modified')}
			>
				Modified ({summaryTotals.modified.toLocaleString()})
			</Button>
			<Button
				variant={changeTypeFilter === 'removed' ? 'default' : 'outline'}
				size="sm"
				onclick={() => setChangeTypeFilter('removed')}
			>
				Removed ({summaryTotals.removed.toLocaleString()})
			</Button>
			<Input
				type="text"
				bind:value={searchQuery}
				oninput={handleSearchInput}
				placeholder="Filter by key or name..."
				class="ml-auto max-w-xs"
			/>
		</div>

		{#if summaryEntries.length > 0}
			<div class="mb-4 flex flex-wrap gap-2">
				{#each summaryEntries as [type, counts]}
					<Button
						variant={selectedType === type ? 'default' : 'outline'}
						size="sm"
						onclick={() => setSelectedType(selectedType === type ? '' : type)}
					>
						{type}: +{counts.added} / ~{counts.modified} / -{counts.removed}
					</Button>
				{/each}
			</div>
		{/if}

		{#if fetchError}
			<p class="mb-3 text-sm text-red-600 dark:text-red-400">{fetchError}</p>
		{/if}

		{#if data.fromId === data.toId}
			<p class="text-muted-foreground text-sm">Select two different versions to compare.</p>
		{:else if totalFilteredCount === 0}
			<p class="text-muted-foreground text-sm">No differences found.</p>
		{:else}
			<p class="text-muted-foreground mb-3 text-sm">
				Showing {diffs.length.toLocaleString()} of {totalFilteredCount.toLocaleString()}
				changes
				{#if totalFilteredCount !== data.totalDiffCount}
					({data.totalDiffCount.toLocaleString()} total)
				{/if}
			</p>
			<div class="space-y-3">
				{#each diffs as diff (`${diff.entityType}:${diff.entityKey}`)}
					{@const explorerUrl = buildExplorerUrl(diff.entityType, diff.entityKey, diff.changeType)}
					<Card.Root class="p-4">
						<div class="flex flex-wrap items-center gap-2">
							<Badge
								variant={diff.changeType === 'added'
									? 'default'
									: diff.changeType === 'removed'
										? 'destructive'
										: 'secondary'}
							>
								{diff.changeType}
							</Badge>
							<a href={explorerUrl} class="font-mono text-sm font-semibold hover:underline">
								{diff.entityType}.{diff.entityKey}
							</a>
							{#if diff.displayName}
								<span class="text-muted-foreground text-sm">({diff.displayName})</span>
							{/if}
							<Button variant="outline" size="sm" class="ml-auto" href={explorerUrl}>
								View entity
							</Button>
						</div>

						{#if diff.changeType === 'modified' && diff.fieldDiffs.length > 0}
							<FieldDiffTable
								diffs={diff.fieldDiffs}
								oldLabel={`v${data.fromId}`}
								newLabel={`v${data.toId}`}
							/>
						{/if}
					</Card.Root>
				{/each}
			</div>

			{#if diffs.length < totalFilteredCount}
				<div class="mt-4 flex flex-wrap items-center gap-2">
					<Button
						variant="outline"
						size="sm"
						disabled={loadingMore}
						onclick={() => fetchMoreDiffs(50)}
					>
						{loadingMore
							? 'Loading...'
							: `Show 50 more (${(totalFilteredCount - diffs.length).toLocaleString()} remaining)`}
					</Button>
					<Button
						variant="outline"
						size="sm"
						disabled={loadingMore}
						onclick={() => fetchMoreDiffs(0)}
					>
						Show all ({totalFilteredCount.toLocaleString()})
					</Button>
				</div>
			{/if}
		{/if}
	{/if}
</div>
