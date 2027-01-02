<script lang="ts">
	import { enhance } from '$app/forms';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let searchQuery = $state('');
	let statusFilter = $state<'all' | 'public' | 'private' | 'equipped' | 'banned'>('all');
	let cleanupDays = $state('30');
	let banSteamInput = $state('');
	let banReasonInput = $state('');

	function formatBytes(bytes: number): string {
		if (bytes < 1024) return `${bytes} B`;
		if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
		return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
	}

	function formatDate(iso: string): string {
		const d = new Date(iso);
		if (Number.isNaN(d.getTime())) return iso;
		return d.toLocaleString();
	}

	let usagePercent = $derived.by(() => {
		if (!data.stats || data.stats.maxTotalBytes <= 0) return 0;
		return Math.min(100, Math.round((data.stats.totalBytes / data.stats.maxTotalBytes) * 100));
	});

	let filteredModels = $derived.by(() => {
		const q = searchQuery.trim().toLowerCase();
		return data.models.filter((m) => {
			if (statusFilter === 'public' && (!m.isPublic || m.isBanned)) return false;
			if (statusFilter === 'private' && (m.isPublic || m.isBanned)) return false;
			if (statusFilter === 'equipped' && m.equippedCount === 0) return false;
			if (statusFilter === 'banned' && !m.isBanned) return false;

			if (!q) return true;
			return (
				m.displayName.toLowerCase().includes(q) ||
				m.modelId.toLowerCase().includes(q) ||
				m.format.toLowerCase().includes(q) ||
				String(m.uploaderId).includes(q) ||
				(m.uploaderName?.toLowerCase().includes(q) ?? false) ||
				(m.uploaderSteamId?.toLowerCase().includes(q) ?? false)
			);
		});
	});
</script>

<div class="mx-auto max-w-6xl space-y-6 px-4 py-6">
	<div class="flex flex-wrap items-center justify-between gap-4">
		<div>
			<h1 class="text-2xl font-bold tracking-tight">CustomKit Admin</h1>
			<p class="text-sm text-muted-foreground">
				Manage uploaded player models, public server catalog, storage quota, and bans.
			</p>
		</div>
		{#if data.authenticated}
			<div class="flex flex-wrap items-center gap-2">
				<Button href="/admin/server-config" variant="outline" size="sm">Server Config Admin</Button>
				<form method="POST" action="?/logout" use:enhance>
					<Button type="submit" variant="outline" size="sm">Sign Out</Button>
				</form>
			</div>
		{/if}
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
					Set <code>CUSTOMKIT_ADMIN_SECRET</code> in your <code>.env</code> / Coolify environment
					variables and restart the server to enable <code>/admin/customkit</code>.
				</Card.Description>
			</Card.Header>
		</Card.Root>
	{:else if !data.authenticated}
		<Card.Root class="mx-auto max-w-md">
			<Card.Header>
				<Card.Title>Admin Sign In</Card.Title>
				<Card.Description>
					Enter your <code>CUSTOMKIT_ADMIN_SECRET</code> to manage CustomKit.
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
							placeholder="Enter CUSTOMKIT_ADMIN_SECRET"
						/>
					</div>
					<Button type="submit" class="w-full">Sign In</Button>
				</form>
			</Card.Content>
		</Card.Root>
	{:else if data.stats}
		<!-- Summary Stats -->
		<div class="grid gap-4 md:grid-cols-3">
			<Card.Root>
				<Card.Header class="pb-2">
					<Card.Description>Storage Usage</Card.Description>
					<Card.Title class="text-xl">
						{formatBytes(data.stats.totalBytes)} / {formatBytes(data.stats.maxTotalBytes)}
					</Card.Title>
				</Card.Header>
				<Card.Content class="space-y-2">
					<div class="h-2 w-full overflow-hidden rounded-full bg-secondary">
						<div
							class="h-full transition-all {usagePercent >= 90 ? 'bg-destructive' : 'bg-primary'}"
							style="width: {usagePercent}%"
						></div>
					</div>
					<p class="truncate text-xs text-muted-foreground" title={data.stats.storageDir}>
						{usagePercent}% used &middot; Max upload {formatBytes(data.stats.maxUploadBytes)} &middot;
						{data.stats.storageDir}
					</p>
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header class="pb-2">
					<Card.Description>Stored Models</Card.Description>
					<Card.Title class="text-xl">{data.stats.totalModels}</Card.Title>
				</Card.Header>
				<Card.Content class="flex flex-wrap gap-2">
					<Badge variant="default">{data.stats.publicModels} Public</Badge>
					<Badge variant="secondary">{data.stats.activeLoadouts} Active Loadouts</Badge>
					{#if data.stats.bannedModels > 0}
						<Badge variant="destructive">{data.stats.bannedModels} Banned</Badge>
					{/if}
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header class="pb-2">
					<Card.Description>Maintenance</Card.Description>
					<Card.Title class="text-base">Cleanup &amp; Rate Limits</Card.Title>
				</Card.Header>
				<Card.Content class="space-y-2.5">
					<form method="POST" action="?/cleanup" use:enhance class="flex items-center gap-2">
						<Input
							name="maxAgeDays"
							type="number"
							min="1"
							max="365"
							bind:value={cleanupDays}
							class="w-20"
						/>
						<span class="text-xs text-muted-foreground">days</span>
						<Button type="submit" variant="outline" size="sm">Prune Unused</Button>
					</form>
					<div class="flex flex-wrap items-center justify-between gap-2 pt-1">
						<span class="text-xs text-muted-foreground">
							Uploads: {data.stats.uploadLimit === 0 ? '∞' : `${data.stats.uploadLimit}/hr`}
							&middot; Trusted ({data.stats.trustedUserCount}): {data.stats.trustedUploadLimit === 0
								? '∞'
								: `${data.stats.trustedUploadLimit}/hr`}
						</span>
						<form method="POST" action="?/clearRateLimits" use:enhance>
							<Button type="submit" variant="outline" size="sm">Reset Limits</Button>
						</form>
					</div>
				</Card.Content>
			</Card.Root>
		</div>

		<!-- Models Table -->
		<Card.Root>
			<Card.Header>
				<div class="flex flex-wrap items-center justify-between gap-3">
					<div>
						<Card.Title>Models ({filteredModels.length})</Card.Title>
						<Card.Description>
							Toggle Public to feature models in the in-game Server Catalog, or Ban/Delete unwanted
							files.
						</Card.Description>
					</div>
					<div class="flex flex-wrap items-center gap-2">
						<Input
							type="search"
							placeholder="Filter name, hash, uploader..."
							bind:value={searchQuery}
							class="w-60"
						/>
						<div class="flex flex-wrap gap-1">
							{#each ['all', 'public', 'private', 'equipped', 'banned'] as const as f}
								<Button
									size="sm"
									variant={statusFilter === f ? 'default' : 'outline'}
									onclick={() => (statusFilter = f)}
								>
									{f[0].toUpperCase() + f.slice(1)}
								</Button>
							{/each}
						</div>
					</div>
				</div>
			</Card.Header>
			<Card.Content>
				{#if filteredModels.length === 0}
					<p class="py-6 text-center text-sm text-muted-foreground">
						No models match the current filter.
					</p>
				{:else}
					<div class="overflow-x-auto">
						<table class="w-full text-left text-sm">
							<thead class="border-b border-border text-xs text-muted-foreground uppercase">
								<tr>
									<th class="py-2 pr-3">Model</th>
									<th class="py-2 pr-3">Format / Size</th>
									<th class="py-2 pr-3">Uploader</th>
									<th class="py-2 pr-3">Status</th>
									<th class="py-2 pr-3">Last Accessed</th>
									<th class="py-2 text-right">Actions</th>
								</tr>
							</thead>
							<tbody class="divide-y divide-border">
								{#each filteredModels as m (m.modelId)}
									<tr class="align-middle">
										<td class="py-3 pr-3">
											<div class="font-medium">{m.displayName}</div>
											<div class="font-mono text-xs text-muted-foreground" title={m.sha256}>
												{m.sha256.slice(0, 12)}...
											</div>
										</td>
										<td class="py-3 pr-3 whitespace-nowrap">
											<Badge variant="outline">{m.format.toUpperCase()}</Badge>
											<span class="ml-1 text-xs">{formatBytes(m.fileSize)}</span>
											{#if !m.isBanned && !m.filePresentOnDisk}
												<Badge variant="destructive" class="ml-1">Missing on Disk</Badge>
											{/if}
										</td>
										<td class="py-3 pr-3 text-xs">
											{#if m.uploaderName}
												<a href="/players/{m.uploaderId}" class="underline hover:opacity-80">
													{m.uploaderName}
												</a>
												<span class="text-muted-foreground"> (#{m.uploaderId})</span>
											{:else}
												<span>User #{m.uploaderId}</span>
											{/if}
											{#if m.uploaderSteamId}
												<div class="font-mono text-muted-foreground">{m.uploaderSteamId}</div>
											{/if}
										</td>
										<td class="py-3 pr-3">
											<div class="flex flex-wrap gap-1">
												{#if m.isBanned}
													<Badge variant="destructive">Banned</Badge>
												{:else if m.isPublic}
													<Badge variant="default">Public</Badge>
												{:else}
													<Badge variant="secondary">Private</Badge>
												{/if}
												{#if m.equippedCount > 0}
													<Badge variant="outline">{m.equippedCount} equipped</Badge>
												{/if}
											</div>
										</td>
										<td class="py-3 pr-3 text-xs whitespace-nowrap text-muted-foreground">
											{formatDate(m.lastAccessedAt)}
										</td>
										<td class="py-3 text-right">
											<div class="flex flex-wrap justify-end gap-1.5">
												{#if !m.isBanned}
													<Button
														href="/api/customkit/models/{m.modelId}/download"
														variant="ghost"
														size="sm"
													>
														Download
													</Button>
													<form method="POST" action="?/togglePublic" use:enhance>
														<input type="hidden" name="modelId" value={m.modelId} />
														<input type="hidden" name="isPublic" value={String(!m.isPublic)} />
														<Button type="submit" variant="outline" size="sm">
															{m.isPublic ? 'Unpublish' : 'Publish'}
														</Button>
													</form>
													<form method="POST" action="?/banModel" use:enhance>
														<input type="hidden" name="modelId" value={m.modelId} />
														<Button type="submit" variant="destructive" size="sm">Ban</Button>
													</form>
												{:else}
													<form method="POST" action="?/unbanModel" use:enhance>
														<input type="hidden" name="modelId" value={m.modelId} />
														<Button type="submit" variant="outline" size="sm">Unban</Button>
													</form>
												{/if}
												<form method="POST" action="?/deleteModel" use:enhance>
													<input type="hidden" name="modelId" value={m.modelId} />
													<Button type="submit" variant="ghost" size="sm">Delete</Button>
												</form>
											</div>
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{/if}
			</Card.Content>
		</Card.Root>

		<!-- Player Loadouts -->
		<Card.Root>
			<Card.Header>
				<Card.Title>Player Loadouts ({data.loadouts.length})</Card.Title>
				<Card.Description>
					Equipped models and client token locks. Use Reset Token if a player wiped their
					CustomKit.cfg.
				</Card.Description>
			</Card.Header>
			<Card.Content>
				{#if data.loadouts.length === 0}
					<p class="py-4 text-center text-sm text-muted-foreground">
						No player loadouts recorded yet.
					</p>
				{:else}
					<div class="overflow-x-auto">
						<table class="w-full text-left text-sm">
							<thead class="border-b border-border text-xs text-muted-foreground uppercase">
								<tr>
									<th class="py-2 pr-3">Player</th>
									<th class="py-2 pr-3">SteamID</th>
									<th class="py-2 pr-3">Equipped Model</th>
									<th class="py-2 pr-3">Token</th>
									<th class="py-2 pr-3">Updated</th>
									<th class="py-2 text-right">Actions</th>
								</tr>
							</thead>
							<tbody class="divide-y divide-border">
								{#each data.loadouts as l (l.userId)}
									<tr class="align-middle">
										<td class="py-2.5 pr-3">
											<div class="flex flex-wrap items-center gap-1.5">
												{#if l.playerName}
													<a
														href="/players/{l.userId}"
														class="font-medium underline hover:opacity-80"
													>
														{l.playerName}
													</a>
													<span class="text-xs text-muted-foreground"> (#{l.userId})</span>
												{:else}
													<span class="font-medium">User #{l.userId}</span>
												{/if}
												{#if l.isTrusted}
													<Badge variant="default">Trusted</Badge>
												{/if}
											</div>
										</td>
										<td class="py-2.5 pr-3 font-mono text-xs text-muted-foreground">
											{l.steamId ?? '—'}
										</td>
										<td class="py-2.5 pr-3 text-xs">
											{#if l.modelId}
												<div class="font-medium">{l.modelDisplayName ?? 'Unknown'}</div>
												<div class="flex flex-wrap items-center gap-1.5">
													<span class="font-mono text-muted-foreground">
														{l.modelId.slice(0, 12)}...
													</span>
													{#if l.faceEnabled === false}
														<Badge variant="outline">Face Off</Badge>
													{:else if l.faceExpression}
														<Badge variant="outline">
															{l.faceExpression}{l.faceBlink === false ? ' · no blink' : ''}
														</Badge>
													{/if}
												</div>
											{:else}
												<span class="text-muted-foreground">Vanilla</span>
											{/if}
										</td>
										<td class="py-2.5 pr-3">
											<Badge variant={l.hasAuthToken ? 'secondary' : 'outline'}>
												{l.hasAuthToken ? 'Bound' : 'Unbound'}
											</Badge>
										</td>
										<td class="py-2.5 pr-3 text-xs whitespace-nowrap text-muted-foreground">
											{formatDate(l.updatedAt)}
										</td>
										<td class="py-2.5 text-right">
											<div class="flex flex-wrap justify-end gap-1.5">
												{#if l.modelId}
													<form method="POST" action="?/unequipPlayer" use:enhance>
														<input type="hidden" name="userId" value={l.userId} />
														<Button type="submit" variant="outline" size="sm">Unequip</Button>
													</form>
												{/if}
												{#if l.hasAuthToken}
													<form method="POST" action="?/resetUserToken" use:enhance>
														<input type="hidden" name="userId" value={l.userId} />
														<Button type="submit" variant="outline" size="sm">Reset Token</Button>
													</form>
												{/if}
												{#if l.steamId}
													<form method="POST" action="?/banSteam" use:enhance>
														<input type="hidden" name="steamId" value={l.steamId} />
														<input type="hidden" name="reason" value="Banned via CustomKit Admin" />
														<Button type="submit" variant="destructive" size="sm">Ban Steam</Button>
													</form>
												{/if}
											</div>
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{/if}
			</Card.Content>
		</Card.Root>

		<!-- Banned SteamIDs -->
		<Card.Root>
			<Card.Header>
				<Card.Title>Banned SteamIDs ({data.bannedSteam.length})</Card.Title>
				<Card.Description>
					Block abusive accounts from uploading or syncing custom models.
				</Card.Description>
			</Card.Header>
			<Card.Content class="space-y-4">
				<form method="POST" action="?/banSteam" use:enhance class="flex flex-wrap items-end gap-3">
					<div class="space-y-1">
						<Label for="ban-steam-id">SteamID</Label>
						<Input
							id="ban-steam-id"
							name="steamId"
							required
							placeholder="7656119..."
							bind:value={banSteamInput}
							class="w-52 font-mono"
						/>
					</div>
					<div class="min-w-56 flex-1 space-y-1">
						<Label for="ban-reason">Reason (optional)</Label>
						<Input
							id="ban-reason"
							name="reason"
							placeholder="Reason for ban"
							bind:value={banReasonInput}
						/>
					</div>
					<Button type="submit" variant="destructive">Ban SteamID</Button>
				</form>

				{#if data.bannedSteam.length > 0}
					<div class="divide-y divide-border rounded-md border">
						{#each data.bannedSteam as b (b.steamId)}
							<div class="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
								<div>
									<span class="font-mono font-medium">{b.steamId}</span>
									{#if b.reason}
										<span class="ml-2 text-xs text-muted-foreground">— {b.reason}</span>
									{/if}
									<span class="ml-2 text-xs text-muted-foreground">
										({formatDate(b.createdAt)})
									</span>
								</div>
								<form method="POST" action="?/unbanSteam" use:enhance>
									<input type="hidden" name="steamId" value={b.steamId} />
									<Button type="submit" variant="outline" size="sm">Unban</Button>
								</form>
							</div>
						{/each}
					</div>
				{/if}
			</Card.Content>
		</Card.Root>
	{/if}
</div>
