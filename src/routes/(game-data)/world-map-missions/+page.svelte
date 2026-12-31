<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { diamondSymbol, factionNames, formatDate, formatDuration, timeAgo } from '#lib/shared.ts';
	import {
		computeResourceBreakdown,
		findMatchingResourceGroup,
		formatWorldMapResourceName,
		sumTerritoryResourcesForFactions,
		WORLD_MAP_RESOURCES,
		type FactionTerritoryResources,
		type WorldEventResourceGoal,
	} from '#lib/world-event-resources.ts';
	import { computeWorldEventTiming, describeWorldEventItemLog } from '#lib/world-event-timing.ts';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Progress } from '#lib/components/ui/progress/index.ts';
	import * as Table from '#lib/components/ui/table/index.ts';

	let { data } = $props();
	let title = $derived(page.data.title);
	let currentUrl = $derived(page.shallow?.url ?? page.url);
	let showTerritoryResources = $derived(currentUrl.searchParams.get('territories') === '1');

	let events = $derived(data.worldEvents.results);
	let updatedAt = $derived(events[0]?.updatedAt ?? null);
	let territoryResources = $derived(data.territoryResources);
	let hasTerritoryResources = $derived(territoryResources.totalTerritories > 0);
	let territoryUpdatedAt = $derived(
		territoryResources.updatedAt ? new Date(territoryResources.updatedAt) : null,
	);
	let activeWarGoals = $derived(
		events.filter((event) => event.completeTime === null && event.eventType === 'AllianceGoal'),
	);
	let activeMissions = $derived(
		events.filter((event) => event.completeTime === null && event.eventType !== 'AllianceGoal'),
	);
	let completedMissions = $derived(events.filter((event) => event.completeTime !== null));

	type WorldEvent = (typeof data.worldEvents.results)[number];

	const factionTextClasses = [
		'',
		'font-semibold text-fjord',
		'font-semibold text-anglea',
		'font-semibold text-chaladon',
		'font-semibold text-merchant',
		'font-semibold text-arashi',
		'font-semibold text-yesha',
	];

	let territoryFactionGroups = $derived.by(() => {
		const entries = Object.values(territoryResources.byFaction).sort(
			(a, b) => a.factionId - b.factionId,
		);
		const allianceBuckets = new Map<number, FactionTerritoryResources[]>();
		const standalone: FactionTerritoryResources[] = [];

		for (const entry of entries) {
			if (entry.allianceId > 0) {
				const list = allianceBuckets.get(entry.allianceId) ?? [];
				list.push(entry);
				allianceBuckets.set(entry.allianceId, list);
			} else {
				standalone.push(entry);
			}
		}

		const groups: Array<{
			key: string;
			label: string | null;
			factions: FactionTerritoryResources[];
			subtotal: ReturnType<typeof sumTerritoryResourcesForFactions> | null;
		}> = [];

		const sortedAlliances = [...allianceBuckets.entries()].sort(
			([, a], [, b]) => a[0].factionId - b[0].factionId,
		);

		for (const [allianceId, members] of sortedAlliances) {
			if (members.length > 1) {
				const memberIds = members.map((m) => m.factionId);
				groups.push({
					key: `alliance-${allianceId}`,
					label: members
						.map((m) => factionNames[m.factionId] ?? `Faction ${m.factionId}`)
						.join(' / '),
					factions: members,
					subtotal: sumTerritoryResourcesForFactions(territoryResources.byFaction, memberIds),
				});
			} else {
				standalone.push(...members);
			}
		}

		if (standalone.length > 0) {
			standalone.sort((a, b) => a.factionId - b.factionId);
			groups.push({
				key: 'standalone',
				label: null,
				factions: standalone,
				subtotal: null,
			});
		}

		return groups;
	});

	function toggleTerritoryResources() {
		const next = !showTerritoryResources;
		showTerritoryResources = next;
		const params = new URLSearchParams(currentUrl.search);
		if (next) params.set('territories', '1');
		else params.delete('territories');
		const target =
			params.size > 0 ? `${currentUrl.pathname}?${params.toString()}` : currentUrl.pathname;
		void goto(target, { shallow: true, replace: true, state: page.state });
	}

	function formatFactionList(factionIds: unknown): string {
		if (!Array.isArray(factionIds)) return '';
		return factionIds.map((id: number) => factionNames[id] ?? `Faction ${id}`).join(', ');
	}

	function clampPercent(current: number, goal: number): number {
		if (goal <= 0) return 0;
		return Math.min(100, Math.max(0, (current / goal) * 100));
	}

	function rawPercent(current: number, goal: number): number {
		if (goal <= 0) return 0;
		return Math.floor((current / goal) * 100);
	}
	function formatShift(seconds: number): string {
		const abs = Math.abs(seconds);
		const sign = seconds > 0 ? '+' : '-';
		return `${sign}${formatDuration(abs)}`;
	}

	function formatMultiplier(mult: number): string {
		return `${mult.toFixed(2)}×`;
	}
</script>

{#snippet resourceGoalBars(resources: WorldEventResourceGoal[], factionIds?: number[])}
	{@const groupTerritories =
		showTerritoryResources && hasTerritoryResources && factionIds && factionIds.length > 0
			? sumTerritoryResourcesForFactions(territoryResources.byFaction, factionIds)
			: null}
	{#if groupTerritories}
		<div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
			<span class="inline-flex items-center gap-1.5">
				<span class="inline-block h-2 w-2 rounded-full bg-sky-500"></span>
				Territories ({groupTerritories.territoryCount} controlled)
			</span>
			<span class="inline-flex items-center gap-1.5">
				<span class="inline-block h-2 w-2 rounded-full bg-amber-500"></span>
				Missions
			</span>
		</div>
	{/if}
	<div class="mt-2 grid max-w-3xl grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2 md:grid-cols-3">
		{#each resources as res (res.Resource)}
			{@const isMet = res.Goal > 0 && res.Current >= res.Goal}
			{@const pct = rawPercent(res.Current, res.Goal)}
			{@const breakdown = groupTerritories
				? computeResourceBreakdown(res.Current, res.Goal, groupTerritories.resources[res.Resource])
				: null}
			<div>
				<p class="text-sm {isMet ? 'text-green-500' : ''}">
					{formatWorldMapResourceName(res.Resource)}:
					{res.Current.toLocaleString()} / {res.Goal.toLocaleString()}
					{pct}%{#if isMet}
						✓{/if}
				</p>
				{#if breakdown}
					<div
						role="progressbar"
						aria-label={formatWorldMapResourceName(res.Resource)}
						aria-valuemin={0}
						aria-valuemax={res.Goal}
						aria-valuenow={res.Current}
						class="relative mt-1 flex h-2 w-full overflow-hidden rounded-full bg-primary/20"
					>
						{#if breakdown.territoryPercent > 0}
							<div
								class="h-full bg-sky-500 transition-all"
								style:width="{breakdown.territoryPercent}%"
							></div>
						{/if}
						{#if breakdown.missionPercent > 0}
							<div
								class="h-full bg-amber-500 transition-all"
								style:width="{breakdown.missionPercent}%"
							></div>
						{/if}
					</div>
					<p class="mt-0.5 text-xs text-muted-foreground">
						Territories: <span class="text-sky-400">
							{breakdown.fromTerritories.toLocaleString()}
						</span>
						· Missions:
						<span class="text-amber-400">{breakdown.fromMissions.toLocaleString()}</span>
					</p>
				{:else}
					<Progress
						value={clampPercent(res.Current, res.Goal)}
						class="mt-1 w-full {isMet ? '[&>*]:bg-green-500' : ''}"
					/>
				{/if}
			</div>
		{/each}
	</div>
{/snippet}

{#snippet resourceGoalSummary(resources: WorldEventResourceGoal[], prefix?: string)}
	<p class="mt-1 flex flex-wrap gap-x-2 text-sm text-muted-foreground">
		{#if prefix}
			<span>{prefix}:</span>
		{/if}
		{#each resources as res, idx (res.Resource)}
			{@const isMet = res.Goal > 0 && res.Current >= res.Goal}
			<span class={isMet ? 'text-green-500' : ''}>
				{formatWorldMapResourceName(res.Resource)}
				{res.Current.toLocaleString()}/{res.Goal.toLocaleString()}{#if isMet}
					✓{/if}{#if idx < resources.length - 1}<span class="ml-2 text-muted-foreground">
						·
					</span>{/if}
			</span>
		{/each}
	</p>
{/snippet}

{#snippet eventEntry(event: WorldEvent)}
	{@const timing = computeWorldEventTiming(event)}
	{@const isStarted = event.startTime <= new Date()}
	{@const isEnded = event.endTime <= new Date()}
	{@const isEventTypeAllianceGoal = event.eventType === 'AllianceGoal'}
	<div class="event-entry">
		<div class="flex flex-wrap items-center gap-2">
			<h3 class="event-name">
				{isEventTypeAllianceGoal ? `${diamondSymbol} ${event.name}` : `${event.name}`}
			</h3>
			{#if timing.hasStartAdjustment}
				<Badge variant="outline" class="text-xs">
					{timing.startShiftSeconds < 0
						? `Started ${formatDuration(Math.abs(timing.startShiftSeconds))} early`
						: `Start delayed ${formatDuration(timing.startShiftSeconds)}`}
				</Badge>
			{/if}
			{#if timing.hasDurationAdjustment}
				{@const durationBadgeDelta =
					event.durationModifier !== 0 && timing.expectedDurationSeconds !== null
						? timing.expectedDurationSeconds - timing.originalDurationSeconds
						: timing.durationDeltaSeconds}
				<Badge
					variant="outline"
					class="text-xs {(durationBadgeDelta ?? event.durationModifier) >= 0
						? 'text-green-500'
						: 'text-amber-500'}"
				>
					{#if durationBadgeDelta !== null && Math.abs(durationBadgeDelta) >= 60}
						Duration {formatShift(durationBadgeDelta)} ({formatMultiplier(
							timing.durationMultiplier,
						)})
					{:else}
						Duration {formatMultiplier(timing.durationMultiplier)}
					{/if}
				</Badge>
			{/if}
			{#if timing.hasRewardAdjustment}
				<Badge variant="outline" class="text-xs">
					Reward {formatMultiplier(timing.rewardMultiplier)}
				</Badge>
			{/if}
		</div>
		<p class="event-objectives">
			{event.objectives}{#if !event.objectives.trim().endsWith('.')}.{/if}
		</p>
		<p class="event-time">
			<span class="text-yellow-900">
				Start{isStarted ? 'ed' : 'ing'}
				{timeAgo(event.startTime)}, End{isEnded ? 'ed' : 's'}
				{timeAgo(event.endTime)} ({formatDate(event.startTime)} to {formatDate(event.endTime)}) ID: {event.id.toLocaleString()}
			</span>
		</p>
		{#if event.completeTime === null && isStarted && event.type !== 'WorldEventControlLocationsAtEndObjective'}
			{#if event.progress.length > 0}
				<div class="event-progress">
					{#each event.progress as faction}
						{@const current = faction?.Current ?? 2}
						{@const goal = faction?.Goal ?? 100}
						{@const percent = rawPercent(current, goal)}
						{@const factions = formatFactionList(faction.FactionIds)}
						{@const resourceGroup = findMatchingResourceGroup(
							event.resourceProgress,
							faction.FactionIds,
						)}
						<div class="mt-2">
							<p>
								Progress: {current.toLocaleString()} / {goal.toLocaleString()}
								{percent}%
							</p>
							<Progress value={clampPercent(current, goal)} class="w-75" />
							{#if resourceGroup && resourceGroup.Resources.length > 0}
								{@render resourceGoalBars(resourceGroup.Resources, resourceGroup.FactionIds)}
							{/if}
							{#if event.progress.length > 1}
								<p>Faction{faction.FactionIds.length > 1 ? 's' : ''}: {factions}</p>
							{/if}
						</div>
					{/each}
				</div>
			{:else if event.resourceProgress.length > 0}
				<div class="event-progress">
					{#each event.resourceProgress as resourceGroup}
						<div class="mt-2">
							{@render resourceGoalBars(resourceGroup.Resources, resourceGroup.FactionIds)}
							{#if event.resourceProgress.length > 1}
								<p>
									Faction{resourceGroup.FactionIds.length > 1 ? 's' : ''}: {formatFactionList(
										resourceGroup.FactionIds,
									)}
								</p>
							{/if}
						</div>
					{/each}
				</div>
			{/if}
		{/if}
		{#if event.progressHistory.length > 0}
			{@const progressHistoryCount = event.progressHistory.length}
			<div class="event-progress-history">
				<details>
					<summary>Progress History ({progressHistoryCount.toLocaleString()})</summary>
					<ol class="ml-6 list-decimal">
						{#each event.progressHistory as history}
							<li>
								{#each history.progress as faction}
									{@const current = faction?.Current ?? 2}
									{@const goal = faction?.Goal ?? 100}
									{@const percent = rawPercent(current, goal)}
									{@const factions = formatFactionList(faction.FactionIds)}
									{@const resourceGroup = findMatchingResourceGroup(
										history.resourceProgress,
										faction.FactionIds,
									)}
									<p>
										{current.toLocaleString()} / {goal.toLocaleString()}
										{percent}%
									</p>
									<Progress value={clampPercent(current, goal)} class="w-75" />
									{#if resourceGroup && resourceGroup.Resources.length > 0}
										{@render resourceGoalSummary(resourceGroup.Resources)}
									{/if}
									{#if history.progress.length > 1}
										<p>Faction{faction.FactionIds.length > 1 ? 's' : ''}: {factions}</p>
									{/if}
								{/each}
								<span class="text-yellow-900">
									{timeAgo(new Date(history.date))} ({formatDate(new Date(history.date))})
								</span>
							</li>
						{/each}
					</ol>
				</details>
			</div>
		{/if}
		{#if event.completeTime !== null}
			{@const duration = (event.completeTime.getTime() - event.startTime.getTime()) / 1000}
			<div class="event-completed">
				{#if event.completedFactions.length > 0}
					{@const factions = event.completedFactions
						.map((id: number) => factionNames[id])
						.join(', ')}
					<p class="text-green-500">
						Winning Faction{event.completedFactions.length > 1 ? 's' : ''}: {factions}
					</p>
				{:else}
					<p class="text-yellow-900">No winning factions... :(</p>
				{/if}
				<p>
					<span class="text-green-500">
						Completed {timeAgo(event.completeTime)} and lasted {formatDuration(duration)} ({formatDate(
							event.completeTime,
						)})
					</span>
				</p>
				{#if event.resourceProgress.length > 0}
					{#each event.resourceProgress as resourceGroup}
						{@const prefix =
							event.resourceProgress.length > 1
								? `Final (${formatFactionList(resourceGroup.FactionIds)})`
								: 'Final'}
						{@render resourceGoalSummary(resourceGroup.Resources, prefix)}
					{/each}
				{/if}
			</div>
		{/if}
		{#if event.logs && event.logs.length > 0}
			<div class="event-coin-logs mt-1">
				<details>
					<summary class="text-sm">
						Coin Activity ({event.logs.length.toLocaleString()})
					</summary>
					<ul class="mt-1 ml-6 list-disc text-sm text-muted-foreground">
						{#each event.logs as log, idx (`${log.time}|${log.itemId}|${idx}`)}
							<li>
								<span class="text-foreground">{describeWorldEventItemLog(log)}</span>
								<span class="text-xs">
									— {timeAgo(new Date(log.time))} ({formatDate(new Date(log.time))})
								</span>
							</li>
						{/each}
					</ul>
				</details>
			</div>
		{/if}
	</div>
{/snippet}

{#snippet missionCard(id: string, heading: string, items: WorldEvent[], emptyMessage: string)}
	<Card.Root {id} class="my-4">
		<Card.Content>
			<h2 class="mt-0!"><a href="#{id}">{heading} ({items.length.toLocaleString()})</a></h2>
			{#if items.length === 0}
				<p class="my-0 text-muted-foreground">{emptyMessage}</p>
			{:else}
				{#each items as event (event.id)}
					{@render eventEntry(event)}
				{/each}
			{/if}
		</Card.Content>
	</Card.Root>
{/snippet}

<h1>{title}</h1>

{#if events.length === 0}
	<p class="text-muted-foreground">No world map missions recorded yet.</p>
{:else}
	<p>
		Displays world map missions and their status. There are {events.length} missions; grouped by active
		war goals, active missions, and completed missions, ordered by newest completion time, then newest
		start time.
		{#if updatedAt}
			<br />
			Updated {timeAgo(updatedAt)} ({formatDate(updatedAt)}).
		{/if}
	</p>

	{#if hasTerritoryResources}
		<div class="my-4 flex flex-wrap items-center gap-3">
			<Button
				variant={showTerritoryResources ? 'default' : 'outline'}
				size="sm"
				onclick={toggleTerritoryResources}
			>
				Territory Resource Breakdown
			</Button>
			{#if showTerritoryResources && territoryUpdatedAt}
				<span class="text-xs text-muted-foreground">
					Territory ownership updated {timeAgo(territoryUpdatedAt)} ({formatDate(
						territoryUpdatedAt,
					)})
				</span>
			{/if}
		</div>
	{/if}

	{@render missionCard(
		'active-war-goals',
		'Active War Goals',
		activeWarGoals,
		'No active war goals.',
	)}

	{#if showTerritoryResources && hasTerritoryResources}
		<Card.Root id="territory-resources" class="my-4">
			<Card.Content>
				<h2 class="mt-0!">
					<a href="#territory-resources">Resources from Territory Ownership</a>
				</h2>
				<p class="mt-1 mb-3 text-sm text-muted-foreground">
					Current resources granted by controlled territories on the world map, separate from
					mission rewards.
					{#if territoryUpdatedAt}
						Territory ownership updated {timeAgo(territoryUpdatedAt)} ({formatDate(
							territoryUpdatedAt,
						)}).
					{/if}
				</p>
				<div class="overflow-x-auto">
					<Table.Root>
						<Table.Header>
							<Table.Row>
								<Table.Head class="px-2">Faction</Table.Head>
								<Table.Head class="px-2 text-right">Territories</Table.Head>
								{#each WORLD_MAP_RESOURCES as resource (resource)}
									<Table.Head class="px-2 text-right">
										{formatWorldMapResourceName(resource)}
									</Table.Head>
								{/each}
								<Table.Head class="px-2 text-right">Total</Table.Head>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{#each territoryFactionGroups as group (group.key)}
								{#each group.factions as faction (faction.factionId)}
									<Table.Row>
										<Table.Cell class="px-2">
											<span class={factionTextClasses[faction.factionId] ?? ''}>
												{factionNames[faction.factionId] ?? `Faction ${faction.factionId}`}
											</span>
										</Table.Cell>
										<Table.Cell class="px-2 text-right font-mono">
											{faction.territoryCount.toLocaleString()}
										</Table.Cell>
										{#each WORLD_MAP_RESOURCES as resource (resource)}
											<Table.Cell class="px-2 text-right font-mono">
												{faction.resources[resource].toLocaleString()}
											</Table.Cell>
										{/each}
										<Table.Cell class="px-2 text-right font-mono font-semibold">
											{faction.totalResources.toLocaleString()}
										</Table.Cell>
									</Table.Row>
								{/each}
								{#if group.subtotal}
									<Table.Row class="bg-muted/30 font-semibold">
										<Table.Cell class="px-2">Alliance Subtotal</Table.Cell>
										<Table.Cell class="px-2 text-right font-mono">
											{group.subtotal.territoryCount.toLocaleString()}
										</Table.Cell>
										{#each WORLD_MAP_RESOURCES as resource (resource)}
											<Table.Cell class="px-2 text-right font-mono">
												{group.subtotal.resources[resource].toLocaleString()}
											</Table.Cell>
										{/each}
										<Table.Cell class="px-2 text-right font-mono">
											{group.subtotal.totalResources.toLocaleString()}
										</Table.Cell>
									</Table.Row>
								{/if}
							{/each}
							<Table.Row class="border-t-2 font-semibold">
								<Table.Cell class="px-2">Map Total</Table.Cell>
								<Table.Cell class="px-2 text-right font-mono">
									{territoryResources.totalTerritories.toLocaleString()}
								</Table.Cell>
								{#each WORLD_MAP_RESOURCES as resource (resource)}
									<Table.Cell class="px-2 text-right font-mono">
										{territoryResources.totalByResource[resource].toLocaleString()}
									</Table.Cell>
								{/each}
								<Table.Cell class="px-2 text-right font-mono">
									{territoryResources.totalResources.toLocaleString()}
								</Table.Cell>
							</Table.Row>
						</Table.Body>
					</Table.Root>
				</div>
			</Card.Content>
		</Card.Root>
	{/if}

	{@render missionCard('active-missions', 'Active Missions', activeMissions, 'No active missions.')}
	{@render missionCard(
		'completed-missions',
		'Completed Missions',
		completedMissions,
		'No completed missions.',
	)}
{/if}

<style>
	.event-entry:first-of-type {
		margin-top: 0 !important;
	}
	.event-entry {
		margin-top: 0.5rem;

		h3,
		p {
			margin-block: 0 !important;
		}
	}
</style>
