<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import * as Pagination from '#lib/components/ui/pagination/index.ts';
	import * as Select from '#lib/components/ui/select/index.ts';
	import FieldDiffTable from '#lib/components/FieldDiffTable.svelte';
	import { formatDate } from '#lib/shared.ts';

	const VERSIONS_PER_PAGE = 10;

	let { data } = $props();

	function sumCounts(counts: Record<string, number>): number {
		return Object.values(counts).reduce((acc, n) => acc + n, 0);
	}

	function sumChanges(
		summary: Record<string, { added: number; modified: number; removed: number }>,
	) {
		let added = 0;
		let modified = 0;
		let removed = 0;
		for (const c of Object.values(summary)) {
			added += c.added;
			modified += c.modified;
			removed += c.removed;
		}
		return { added, modified, removed };
	}

	function handleTypeFilterChange(value: string) {
		const params = new URLSearchParams(page.url.search);
		if (!value || value === 'ALL') {
			params.delete('type');
		} else {
			params.set('type', value);
		}
		void goto(params.size > 0 ? `${page.url.pathname}?${params.toString()}` : page.url.pathname, {
			replace: true,
			reset: false,
		});
	}

	function buildExplorerUrl(
		entityType: string,
		entityKey: string | null,
		versionId: number,
	): string {
		const params = new URLSearchParams({
			type: entityType,
		});
		if (entityKey) {
			params.set('key', entityKey);
		}
		if (versionId !== data.latestVersionId) {
			params.set('v', String(versionId));
		}
		return `/server-config/explorer?${params.toString()}`;
	}

	let changeTypeFilter = $derived<'all' | 'added' | 'modified' | 'removed'>(data.changeTypeFilter);
	let diffs = $derived(data.changelog);
	let totalFilteredCount = $derived(data.totalFilteredCount);

	let loadingMore = $state(false);
	let fetchError = $state<string | null>(null);
	let activeController: AbortController | null = null;

	$effect(() => {
		data.selectedVersion?.id;
		data.entityTypeFilter;
		data.changeTypeFilter;
		activeController?.abort();
		activeController = null;
		loadingMore = false;
		fetchError = null;
	});

	$effect(() => {
		data.selectedVersion?.id;
		return () => {
			activeController?.abort();
		};
	});

	async function fetchMoreDiffs(limit: number) {
		if (!data.selectedVersion || data.prevVersionId === null) {
			return;
		}

		activeController?.abort();
		const controller = new AbortController();
		activeController = controller;

		fetchError = null;
		loadingMore = true;

		try {
			const params = new URLSearchParams({
				from: String(data.prevVersionId),
				to: String(data.selectedVersion.id),
				changeType: changeTypeFilter,
				offset: String(diffs.length),
				limit: String(limit),
				includeSummary: 'false',
			});
			if (data.entityTypeFilter) {
				params.set('type', data.entityTypeFilter);
			}

			const res = await fetch(`/api/server-config/compare?${params.toString()}`, {
				signal: controller.signal,
			});
			if (!res.ok) {
				throw new Error(`Failed to load diffs (HTTP ${res.status})`);
			}
			const payload = (await res.json()) as {
				diffs: typeof data.changelog;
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

	function getVersionPageFromUrl(): number {
		const totalPages = Math.max(1, Math.ceil(data.versions.length / VERSIONS_PER_PAGE));
		const raw = page.url.searchParams.get('page');
		if (raw && /^[1-9]\d*$/.test(raw)) {
			return Math.min(totalPages, Number(raw));
		}
		if (data.selectedVersion) {
			const idx = data.versions.findIndex((v) => v.id === data.selectedVersion!.id);
			if (idx >= 0) {
				return Math.floor(idx / VERSIONS_PER_PAGE) + 1;
			}
		}
		return 1;
	}

	let versionsPage = $state(getVersionPageFromUrl());

	$effect(() => {
		versionsPage = getVersionPageFromUrl();
	});

	function handleVersionsPageChange(nextPage: number) {
		const totalPages = Math.max(1, Math.ceil(data.versions.length / VERSIONS_PER_PAGE));
		const clamped = Math.max(1, Math.min(totalPages, nextPage));
		versionsPage = clamped;

		const params = new URLSearchParams(page.url.search);
		if (clamped <= 1) {
			params.delete('page');
		} else {
			params.set('page', String(clamped));
		}
		const target =
			params.size > 0 ? `${page.url.pathname}?${params.toString()}` : page.url.pathname;
		void goto(target, { replace: true, reset: false });
	}

	let pageStart = $derived((versionsPage - 1) * VERSIONS_PER_PAGE);
	let pageEnd = $derived(Math.min(data.versions.length, pageStart + VERSIONS_PER_PAGE));
	let pagedVersions = $derived(data.versions.slice(pageStart, pageEnd));

	function buildInspectUrl(versionId: number): string {
		const params = new URLSearchParams();
		if (versionId !== data.latestVersionId) {
			params.set('v', String(versionId));
		}
		const idx = data.versions.findIndex((v) => v.id === versionId);
		const targetPage = idx >= 0 ? Math.floor(idx / VERSIONS_PER_PAGE) + 1 : 1;
		if (targetPage > 1) {
			params.set('page', String(targetPage));
		}
		if (data.entityTypeFilter) {
			params.set('type', data.entityTypeFilter);
		}
		if (changeTypeFilter !== 'all') {
			params.set('changeType', changeTypeFilter);
		}
		return params.size > 0 ? `/server-config?${params.toString()}` : '/server-config';
	}

	function setChangeTypeFilter(next: 'all' | 'added' | 'modified' | 'removed') {
		if (changeTypeFilter === next) return;
		changeTypeFilter = next;

		const params = new URLSearchParams(page.url.search);
		if (next === 'all') {
			params.delete('changeType');
		} else {
			params.set('changeType', next);
		}
		const target =
			params.size > 0 ? `${page.url.pathname}?${params.toString()}` : page.url.pathname;
		void goto(target, { replace: true, reset: false });
	}

	let summaryTotals = $derived.by(() => {
		const summary = data.selectedChangeSummary;
		if (!summary) return { added: 0, modified: 0, removed: 0 };
		if (data.entityTypeFilter) {
			const c = summary[data.entityTypeFilter];
			return c ? { ...c } : { added: 0, modified: 0, removed: 0 };
		}
		return sumChanges(summary);
	});

	let addedCount = $derived(summaryTotals.added);
	let modifiedCount = $derived(summaryTotals.modified);
	let removedCount = $derived(summaryTotals.removed);
	let allChangesCount = $derived(addedCount + modifiedCount + removedCount);

	function getTypeChangeCount(entityType: string): number {
		const summary = data.selectedChangeSummary;
		if (!summary) return 0;
		if (entityType === 'ALL') {
			const totals = sumChanges(summary);
			return totals.added + totals.modified + totals.removed;
		}
		const c = summary[entityType];
		return c ? c.added + c.modified + c.removed : 0;
	}

	function formatChangelogTypeLabel(entityType: string): string {
		const count = getTypeChangeCount(entityType).toLocaleString();
		return entityType === 'ALL' ? `All entity types (${count})` : `${entityType} (${count})`;
	}

	let changedEntityTypes = $derived(
		data.availableEntityTypes.filter(
			(t) => getTypeChangeCount(t) > 0 || t === data.entityTypeFilter,
		),
	);
</script>

<h1>{page.data.title}</h1>

<div class="my-4 flex flex-wrap items-center gap-3">
	<Button variant="outline" href="/server-config/compare">Compare Versions</Button>
	<Button variant="outline" href="/server-config/explorer">Entity Explorer</Button>
</div>

<div class="my-4">
	{#if data.versions.length === 0}
		<p class="text-muted-foreground">No server config versions recorded yet.</p>
	{:else}
		<div class="flex flex-wrap items-baseline justify-between gap-2">
			<h2>Version History</h2>
			<span class="text-sm text-muted-foreground">
				Showing {pageStart + 1}–{pageEnd} of {data.versions.length.toLocaleString()} versions
			</span>
		</div>
		<div class="overflow-x-auto">
			<table class="w-full">
				<thead>
					<tr>
						<th>Version</th>
						<th>Label</th>
						<th>Dataset</th>
						<th>First Seen</th>
						<th>Last Seen</th>
						<th class="text-right">Entities</th>
						<th>Changes</th>
						<th>Actions</th>
					</tr>
				</thead>
				<tbody>
					{#each pagedVersions as version, i (version.id)}
						{@const globalIndex = pageStart + i}
						{@const totalEntities = sumCounts(version.entityCounts)}
						{@const totals = sumChanges(version.changeSummary)}
						{@const prevVersion = data.versions[globalIndex + 1]}
						{@const isSelected = data.selectedVersion?.id === version.id}
						<tr class={isSelected ? 'bg-muted/40' : ''}>
							<td class="font-medium whitespace-nowrap">
								v{version.id}
								{#if version.id === data.latestVersionId}
									<Badge class="ml-1">Latest</Badge>
								{/if}
							</td>
							<td>{version.label ?? '—'}</td>
							<td class="text-sm text-muted-foreground">{version.dataSetId ?? '—'}</td>
							<td class="text-sm whitespace-nowrap">
								{formatDate(new Date(version.firstSeenAt))}
							</td>
							<td class="text-sm whitespace-nowrap">
								{formatDate(new Date(version.lastSeenAt))}
							</td>
							<td class="text-right">{totalEntities.toLocaleString()}</td>
							<td class="text-sm whitespace-nowrap">
								{#if version.id === data.initialVersionId}
									<span class="text-muted-foreground">Initial</span>
								{:else}
									<span class="text-green-600 dark:text-green-400">+{totals.added}</span>
									/
									<span class="text-amber-600 dark:text-amber-400">~{totals.modified}</span>
									/
									<span class="text-red-600 dark:text-red-400">-{totals.removed}</span>
								{/if}
							</td>
							<td class="whitespace-nowrap">
								<Button variant="outline" size="sm" href={buildInspectUrl(version.id)}>
									Inspect
								</Button>
								{#if prevVersion}
									<Button
										variant="outline"
										size="sm"
										href={`/server-config/compare?from=${prevVersion.id}&to=${version.id}`}
									>
										Compare vs v{prevVersion.id}
									</Button>
								{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>

		{#if data.versions.length > VERSIONS_PER_PAGE}
			<Pagination.Root
				count={data.versions.length}
				perPage={VERSIONS_PER_PAGE}
				bind:page={versionsPage}
				onPageChange={handleVersionsPageChange}
				class="mt-4"
			>
				{#snippet children({ pages, currentPage })}
					<Pagination.Content>
						<Pagination.Item>
							<Pagination.PrevButton />
						</Pagination.Item>
						{#each pages as p (p.key)}
							{#if p.type === 'ellipsis'}
								<Pagination.Item>
									<Pagination.Ellipsis />
								</Pagination.Item>
							{:else}
								<Pagination.Item>
									<Pagination.Link page={p} isActive={currentPage === p.value}>
										{p.value}
									</Pagination.Link>
								</Pagination.Item>
							{/if}
						{/each}
						<Pagination.Item>
							<Pagination.NextButton />
						</Pagination.Item>
					</Pagination.Content>
				{/snippet}
			</Pagination.Root>
		{/if}

		{#if data.selectedVersion}
			<h2 class="mt-8">
				Changelog for v{data.selectedVersion.id}
				{#if data.selectedVersion.label}
					<span class="text-base font-normal text-muted-foreground">
						— {data.selectedVersion.label}
					</span>
				{/if}
			</h2>

			{#if data.isInitialVersion}
				<p class="text-sm text-muted-foreground">
					This is the initial baseline snapshot. All {sumCounts(
						data.selectedVersion.entityCounts,
					).toLocaleString()} entities were recorded as initial state.
				</p>
			{:else}
				<div class="my-3 flex flex-wrap items-center gap-3">
					<span class="text-sm font-medium">Entity Type:</span>
					<Select.Root
						type="single"
						value={data.entityTypeFilter || 'ALL'}
						onValueChange={handleTypeFilterChange}
					>
						<Select.Trigger class="min-w-56">
							{formatChangelogTypeLabel(data.entityTypeFilter || 'ALL')}
						</Select.Trigger>
						<Select.Content>
							<Select.Group>
								<Select.Item value="ALL" label={formatChangelogTypeLabel('ALL')}>
									{formatChangelogTypeLabel('ALL')}
								</Select.Item>
								{#each changedEntityTypes as entityType}
									<Select.Item value={entityType} label={formatChangelogTypeLabel(entityType)}>
										{formatChangelogTypeLabel(entityType)}
									</Select.Item>
								{/each}
							</Select.Group>
						</Select.Content>
					</Select.Root>
					<div class="flex flex-wrap items-center gap-2">
						<Button
							variant={changeTypeFilter === 'all' ? 'default' : 'outline'}
							size="sm"
							onclick={() => setChangeTypeFilter('all')}
						>
							All ({allChangesCount.toLocaleString()})
						</Button>
						<Button
							variant={changeTypeFilter === 'added' ? 'default' : 'outline'}
							size="sm"
							onclick={() => setChangeTypeFilter('added')}
						>
							Added ({addedCount.toLocaleString()})
						</Button>
						<Button
							variant={changeTypeFilter === 'modified' ? 'default' : 'outline'}
							size="sm"
							onclick={() => setChangeTypeFilter('modified')}
						>
							Modified ({modifiedCount.toLocaleString()})
						</Button>
						<Button
							variant={changeTypeFilter === 'removed' ? 'default' : 'outline'}
							size="sm"
							onclick={() => setChangeTypeFilter('removed')}
						>
							Removed ({removedCount.toLocaleString()})
						</Button>
					</div>
					<span class="text-sm text-muted-foreground">
						Showing {diffs.length.toLocaleString()} of {totalFilteredCount.toLocaleString()}
						changes
					</span>
				</div>

				{#if fetchError}
					<p class="mb-3 text-sm text-red-600 dark:text-red-400">{fetchError}</p>
				{/if}

				{#if totalFilteredCount === 0}
					<p class="text-sm text-muted-foreground">No changes match this filter.</p>
				{:else}
					<div class="space-y-3">
						{#each diffs as diff (`${diff.entityType}:${diff.entityKey}`)}
							{@const explorerUrl = buildExplorerUrl(
								diff.entityType,
								diff.entityKey,
								data.selectedVersion.id,
							)}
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
										<span class="text-sm text-muted-foreground">({diff.displayName})</span>
									{/if}
									<Button variant="outline" size="sm" class="ml-auto" href={explorerUrl}>
										View entity
									</Button>
								</div>

								{#if diff.changeType === 'modified' && diff.fieldDiffs.length > 0}
									<FieldDiffTable diffs={diff.fieldDiffs} oldLabel="Old" newLabel="New" />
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
		{/if}
	{/if}
</div>

<style>
	table {
		& thead th {
			text-align: left;
			border-bottom: 1px solid var(--color-goiyellow-header);
			padding: 0.35rem 0.5rem;
		}
		& tbody td {
			padding: 0.35rem 0.5rem;
		}
	}
</style>
