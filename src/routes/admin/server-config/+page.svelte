<script lang="ts">
	import { enhance } from '$app/forms';
	import { untrack } from 'svelte';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import * as Pagination from '#lib/components/ui/pagination/index.ts';
	import { formatDate } from '#lib/shared.ts';
	import type { ActionData, PageData } from './$types';

	const PER_PAGE = 20;

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let searchQuery = $state('');
	let visibilityFilter = $state<'all' | 'visible' | 'hidden'>('all');
	let currentPage = $state(1);
	let selectedIds = $state<number[]>([]);
	let drafts = $state<Record<number, { label: string; dataSetId: string }>>({});

	function getDraft(version: (typeof data.versions)[number]) {
		return (
			drafts[version.id] ?? {
				label: version.label ?? '',
				dataSetId: version.dataSetId ?? '',
			}
		);
	}

	function setDraftField(
		version: (typeof data.versions)[number],
		field: 'label' | 'dataSetId',
		value: string,
	) {
		const current = getDraft(version);
		drafts[version.id] = {
			...current,
			[field]: value,
		};
	}

	function isDirty(version: (typeof data.versions)[number]): boolean {
		const draft = drafts[version.id];
		if (!draft) return false;
		return (
			draft.label.trim() !== (version.label ?? '') ||
			draft.dataSetId.trim() !== (version.dataSetId ?? '')
		);
	}

	// Prune stale drafts and selection IDs whenever server data refreshes
	$effect(() => {
		const byId = new Map(data.versions.map((v) => [v.id, v]));
		untrack(() => {
			for (const key of Object.keys(drafts)) {
				const id = Number(key);
				const serverRow = byId.get(id);
				const draft = drafts[id];
				if (
					!serverRow ||
					(draft &&
						draft.label.trim() === (serverRow.label ?? '') &&
						draft.dataSetId.trim() === (serverRow.dataSetId ?? ''))
				) {
					delete drafts[id];
				}
			}
			const nextSelected = selectedIds.filter((id) => byId.has(id));
			if (nextSelected.length !== selectedIds.length) {
				selectedIds = nextSelected;
			}
		});
	});

	let filteredVersions = $derived.by(() => {
		const q = searchQuery.trim().toLowerCase();
		return data.versions.filter((v) => {
			if (visibilityFilter === 'visible' && v.isHidden) return false;
			if (visibilityFilter === 'hidden' && !v.isHidden) return false;

			if (!q) return true;
			return (
				`v${v.id}`.includes(q) ||
				String(v.id).includes(q) ||
				(v.label?.toLowerCase().includes(q) ?? false) ||
				(v.dataSetId?.toLowerCase().includes(q) ?? false) ||
				(v.submitterName?.toLowerCase().includes(q) ?? false) ||
				(v.submitterId !== null && String(v.submitterId).includes(q)) ||
				v.contentHash.toLowerCase().includes(q)
			);
		});
	});

	let totalPages = $derived(Math.max(1, Math.ceil(filteredVersions.length / PER_PAGE)));

	$effect(() => {
		void searchQuery;
		void visibilityFilter;
		currentPage = 1;
	});

	$effect(() => {
		if (currentPage > totalPages) {
			currentPage = totalPages;
		}
	});

	let pageStart = $derived((currentPage - 1) * PER_PAGE);
	let pageEnd = $derived(Math.min(filteredVersions.length, pageStart + PER_PAGE));
	let pagedVersions = $derived(filteredVersions.slice(pageStart, pageEnd));

	let selectedIdSet = $derived(new Set(selectedIds));
	let allOnPageSelected = $derived(
		pagedVersions.length > 0 && pagedVersions.every((v) => selectedIdSet.has(v.id)),
	);

	function toggleSelect(id: number) {
		if (selectedIdSet.has(id)) {
			selectedIds = selectedIds.filter((x) => x !== id);
		} else {
			selectedIds = [...selectedIds, id];
		}
	}

	function toggleSelectPage() {
		const pageIds = pagedVersions.map((v) => v.id);
		if (allOnPageSelected) {
			const pageIdSet = new Set(pageIds);
			selectedIds = selectedIds.filter((id) => !pageIdSet.has(id));
		} else {
			const merged = new Set([...selectedIds, ...pageIds]);
			selectedIds = Array.from(merged);
		}
	}
</script>

<div class="mx-auto max-w-6xl space-y-6 px-4 py-6">
	<div class="flex flex-wrap items-center justify-between gap-4">
		<div>
			<h1 class="text-2xl font-bold tracking-tight">Server Config Admin</h1>
			<p class="text-sm text-muted-foreground">
				Edit version labels and dataset IDs, or hide spammy test configs from public views.
			</p>
		</div>
		<div class="flex flex-wrap items-center gap-2">
			<Button href="/server-config" variant="outline" size="sm">Public Versions</Button>
			{#if data.authenticated}
				<Button href="/admin/customkit" variant="outline" size="sm">CustomKit Admin</Button>
				<form method="POST" action="?/logout" use:enhance>
					<Button type="submit" variant="outline" size="sm">Sign Out</Button>
				</form>
			{/if}
		</div>
	</div>

	{#if form?.error}
		<div
			class="rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive"
		>
			{form.error}
		</div>
	{/if}
	{#if form?.message}
		<div class="rounded-md border border-border bg-secondary/40 px-4 py-3 text-sm">
			{form.message}
		</div>
	{/if}

	{#if !data.adminConfigured}
		<Card.Root>
			<Card.Header>
				<Card.Title>Admin Secret Not Configured</Card.Title>
				<Card.Description>
					Set <code>ADMIN_SECRET</code> (or <code>CUSTOMKIT_ADMIN_SECRET</code>) in your
					<code>.env</code> / Coolify environment variables and restart the server to enable
					<code>/admin/server-config</code>.
				</Card.Description>
			</Card.Header>
		</Card.Root>
	{:else if !data.authenticated}
		<Card.Root class="mx-auto max-w-md">
			<Card.Header>
				<Card.Title>Admin Sign In</Card.Title>
				<Card.Description>
					Enter your admin secret to manage server config versions.
				</Card.Description>
			</Card.Header>
			<Card.Content>
				<form method="POST" action="?/login" use:enhance class="space-y-4">
					<div class="space-y-2">
						<Label for="admin-secret">Admin Secret</Label>
						<Input
							id="admin-secret"
							name="secret"
							type="password"
							required
							autocomplete="current-password"
							placeholder="Enter admin secret"
						/>
					</div>
					<Button type="submit" class="w-full">Sign In</Button>
				</form>
			</Card.Content>
		</Card.Root>
	{:else if data.stats}
		<!-- Summary Stats -->
		<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
			<Card.Root>
				<Card.Header class="pb-2">
					<Card.Description>Total Versions</Card.Description>
					<Card.Title class="text-xl">{data.stats.totalVersions.toLocaleString()}</Card.Title>
				</Card.Header>
			</Card.Root>
			<Card.Root>
				<Card.Header class="pb-2">
					<Card.Description>Visible Versions</Card.Description>
					<Card.Title class="text-xl">{data.stats.visibleVersions.toLocaleString()}</Card.Title>
				</Card.Header>
				{#if data.stats.totalVersions > 0 && data.stats.visibleVersions === 0}
					<Card.Content class="pt-0">
						<Badge variant="destructive">All versions hidden</Badge>
					</Card.Content>
				{/if}
			</Card.Root>
			<Card.Root>
				<Card.Header class="pb-2">
					<Card.Description>Hidden Versions</Card.Description>
					<Card.Title class="text-xl">{data.stats.hiddenVersions.toLocaleString()}</Card.Title>
				</Card.Header>
			</Card.Root>
			<Card.Root>
				<Card.Header class="pb-2">
					<Card.Description>Latest Visible</Card.Description>
					<Card.Title class="text-xl">
						{data.stats.latestVisibleVersionId !== null
							? `v${data.stats.latestVisibleVersionId}`
							: '—'}
					</Card.Title>
				</Card.Header>
			</Card.Root>
		</div>

		<!-- Versions Table -->
		<Card.Root>
			<Card.Header>
				<div class="flex flex-wrap items-center justify-between gap-3">
					<div>
						<Card.Title>Versions ({filteredVersions.length.toLocaleString()})</Card.Title>
						<Card.Description>
							Hidden versions stay in the database to preserve entity history and raw hash
							deduplication, but are omitted from public pages and version dropdowns.
						</Card.Description>
					</div>
					<div class="flex flex-wrap items-center gap-2">
						<Input
							type="search"
							placeholder="Filter v#, label, dataset, submitter..."
							bind:value={searchQuery}
							class="w-64"
						/>
						<div class="flex flex-wrap gap-1">
							{#each ['all', 'visible', 'hidden'] as const as f}
								<Button
									size="sm"
									variant={visibilityFilter === f ? 'default' : 'outline'}
									onclick={() => (visibilityFilter = f)}
								>
									{f[0].toUpperCase() + f.slice(1)}
								</Button>
							{/each}
						</div>
					</div>
				</div>

				{#if selectedIds.length > 0}
					<div
						class="mt-3 flex flex-wrap items-center gap-2 rounded-md border border-border bg-secondary/40 px-3 py-2 text-sm"
					>
						<span class="font-medium">{selectedIds.length} selected</span>
						<form
							method="POST"
							action="?/bulkSetHidden"
							use:enhance={() => {
								return async ({ update }) => {
									await update();
									selectedIds = [];
								};
							}}
						>
							<input type="hidden" name="versionIds" value={selectedIds.join(',')} />
							<input type="hidden" name="isHidden" value="true" />
							<Button type="submit" variant="destructive" size="sm">Hide Selected</Button>
						</form>
						<form
							method="POST"
							action="?/bulkSetHidden"
							use:enhance={() => {
								return async ({ update }) => {
									await update();
									selectedIds = [];
								};
							}}
						>
							<input type="hidden" name="versionIds" value={selectedIds.join(',')} />
							<input type="hidden" name="isHidden" value="false" />
							<Button type="submit" variant="outline" size="sm">Unhide Selected</Button>
						</form>
						<Button type="button" variant="ghost" size="sm" onclick={() => (selectedIds = [])}>
							Clear
						</Button>
					</div>
				{/if}
			</Card.Header>
			<Card.Content>
				{#if filteredVersions.length === 0}
					<p class="py-6 text-center text-sm text-muted-foreground">
						No server config versions match the current filter.
					</p>
				{:else}
					<div class="mb-2 text-xs text-muted-foreground">
						Showing {pageStart + 1}–{pageEnd} of {filteredVersions.length.toLocaleString()} versions
					</div>
					<div class="overflow-x-auto">
						<table class="w-full text-left text-sm">
							<thead class="border-b border-border text-xs text-muted-foreground uppercase">
								<tr>
									<th class="w-8 py-2 pr-2">
										<input
											type="checkbox"
											aria-label="Select all versions on this page"
											checked={allOnPageSelected}
											onchange={toggleSelectPage}
										/>
									</th>
									<th class="py-2 pr-3">Version</th>
									<th class="min-w-44 py-2 pr-3">Label</th>
									<th class="min-w-40 py-2 pr-3">Dataset</th>
									<th class="py-2 pr-3">Seen / Submitter</th>
									<th class="py-2 pr-3">Changes</th>
									<th class="py-2 text-right">Actions</th>
								</tr>
							</thead>
							<tbody class="divide-y divide-border">
								{#each pagedVersions as v (v.id)}
									{@const formId = `version-meta-${v.id}`}
									{@const draft = getDraft(v)}
									{@const dirty = isDirty(v)}
									<tr class="align-middle {v.isHidden ? 'bg-muted/30 opacity-75' : ''}">
										<td class="py-3 pr-2">
											<input
												type="checkbox"
												aria-label={`Select v${v.id}`}
												checked={selectedIdSet.has(v.id)}
												onchange={() => toggleSelect(v.id)}
											/>
											<form
												id={formId}
												method="POST"
												action="?/updateMetadata"
												use:enhance={() => {
													return async ({ update }) => {
														await update({ reset: false });
													};
												}}
												class="hidden"
											>
												<input type="hidden" name="versionId" value={v.id} />
											</form>
										</td>
										<td class="py-3 pr-3 whitespace-nowrap">
											<div class="flex flex-wrap items-center gap-1.5 font-medium">
												<span>v{v.id}</span>
												{#if v.id === data.stats.latestVisibleVersionId}
													<Badge variant="default">Latest</Badge>
												{/if}
												{#if v.isHidden}
													<Badge variant="destructive">Hidden</Badge>
												{/if}
											</div>
											<div class="font-mono text-xs text-muted-foreground" title={v.contentHash}>
												{v.contentHash.slice(0, 10)}… · {v.rawHashCount} hash{v.rawHashCount === 1
													? ''
													: 'es'}
											</div>
										</td>
										<td class="py-3 pr-3">
											<Input
												form={formId}
												name="label"
												aria-label={`Label for v${v.id}`}
												placeholder="Optional label"
												maxlength={255}
												value={draft.label}
												oninput={(e) => setDraftField(v, 'label', e.currentTarget.value)}
												class="h-8 text-sm"
											/>
										</td>
										<td class="py-3 pr-3">
											<Input
												form={formId}
												name="dataSetId"
												aria-label={`Dataset ID for v${v.id}`}
												placeholder="Dataset ID"
												maxlength={128}
												value={draft.dataSetId}
												oninput={(e) => setDraftField(v, 'dataSetId', e.currentTarget.value)}
												class="h-8 font-mono text-xs"
											/>
										</td>
										<td class="py-3 pr-3 text-xs whitespace-nowrap text-muted-foreground">
											<div>{formatDate(new Date(v.firstSeenAt))}</div>
											{#if v.lastSeenAt !== v.firstSeenAt}
												<div class="opacity-80">Last: {formatDate(new Date(v.lastSeenAt))}</div>
											{/if}
											{#if v.submitterId !== null}
												<div>
													{#if v.submitterName}
														<a href="/players/{v.submitterId}" class="underline hover:opacity-80">
															{v.submitterName}
														</a>
														<span> (#{v.submitterId})</span>
													{:else}
														<span>User #{v.submitterId}</span>
													{/if}
												</div>
											{/if}
										</td>
										<td class="py-3 pr-3 text-xs whitespace-nowrap">
											{#if v.isInitial}
												<span class="text-muted-foreground">Initial</span>
											{:else}
												<span class="text-green-600 dark:text-green-400">
													+{v.changeTotals.added}
												</span>
												/
												<span class="text-amber-600 dark:text-amber-400">
													~{v.changeTotals.modified}
												</span>
												/
												<span class="text-red-600 dark:text-red-400">
													-{v.changeTotals.removed}
												</span>
											{/if}
											<div class="text-muted-foreground">
												{v.entityCount.toLocaleString()} entities
											</div>
										</td>
										<td class="py-3 text-right whitespace-nowrap">
											<div class="flex flex-wrap justify-end gap-1.5">
												<Button
													form={formId}
													type="submit"
													variant={dirty ? 'default' : 'outline'}
													size="sm"
													disabled={!dirty}
												>
													Save
												</Button>
												<form method="POST" action="?/toggleHidden" use:enhance>
													<input type="hidden" name="versionId" value={v.id} />
													<input type="hidden" name="isHidden" value={String(!v.isHidden)} />
													<Button
														type="submit"
														variant={v.isHidden ? 'outline' : 'destructive'}
														size="sm"
													>
														{v.isHidden ? 'Unhide' : 'Hide'}
													</Button>
												</form>
												{#if !v.isHidden}
													<Button href="/server-config?v={v.id}" variant="ghost" size="sm">
														Inspect
													</Button>
												{/if}
											</div>
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>

					{#if filteredVersions.length > PER_PAGE}
						<Pagination.Root
							count={filteredVersions.length}
							perPage={PER_PAGE}
							bind:page={currentPage}
							class="mt-4"
						>
							{#snippet children({ pages, currentPage: activePage })}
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
												<Pagination.Link page={p} isActive={activePage === p.value}>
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
				{/if}
			</Card.Content>
		</Card.Root>
	{/if}
</div>
