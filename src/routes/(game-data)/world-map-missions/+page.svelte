<script lang="ts">
	import { page } from '$app/state';
	import { diamondSymbol, factionNames, formatDate, formatDuration, timeAgo } from '#lib/shared.ts';
	import {
		findMatchingResourceGroup,
		formatWorldMapResourceName,
		type WorldEventResourceGoal,
	} from '#lib/world-event-resources.ts';
	import { computeWorldEventTiming, describeWorldEventItemLog } from '#lib/world-event-timing.ts';
	import { Badge } from '#lib/components/ui/badge/index.ts';

	import * as Card from '#lib/components/ui/card/index.ts';
	import { Progress } from '#lib/components/ui/progress/index.ts';

	let { data } = $props();
	let title = $derived(page.data.title);
	let updatedAt = $derived(data.worldEvents.results[0]?.updatedAt ?? null);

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

{#snippet resourceGoalBars(resources: WorldEventResourceGoal[])}
	<div class="mt-2 grid max-w-3xl grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2 md:grid-cols-3">
		{#each resources as res (res.Resource)}
			{@const isMet = res.Goal > 0 && res.Current >= res.Goal}
			{@const pct = rawPercent(res.Current, res.Goal)}
			<div>
				<p class="text-sm {isMet ? 'text-green-500' : ''}">
					{formatWorldMapResourceName(res.Resource)}:
					{res.Current.toLocaleString()} / {res.Goal.toLocaleString()}
					{pct}%{#if isMet}
						✓{/if}
				</p>
				<Progress
					value={clampPercent(res.Current, res.Goal)}
					class="mt-1 w-full {isMet ? '[&>*]:bg-green-500' : ''}"
				/>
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

<h1>{title}</h1>

{#if data.worldEvents.results.length === 0}
	<p class="text-muted-foreground">No world map missions recorded yet.</p>
{:else}
	<p>
		Displays world map missions and their status. There are {data.worldEvents.results.length} missions;
		ordered by active first, newest completion time, then newest start time.
		{#if updatedAt}
			<br />
			Updated {timeAgo(updatedAt)} ({formatDate(updatedAt)}).
		{/if}
	</p>

	<Card.Root id="mission-card" class="my-4">
		<Card.Content>
			{#each data.worldEvents.results as event}
				{@const timing = computeWorldEventTiming(event)}
				{@const isStarted = timing.startTime <= new Date()}
				{@const isEnded = timing.endTime <= new Date()}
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
							<Badge
								variant="outline"
								class="text-xs {(timing.durationDeltaSeconds ?? 0) >= 0
									? 'text-green-500'
									: 'text-amber-500'}"
							>
								{#if timing.durationDeltaSeconds !== null && Math.abs(timing.durationDeltaSeconds) >= 60}
									Duration {formatShift(timing.durationDeltaSeconds)} ({formatMultiplier(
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
					<div class="event-time space-y-0.5 text-sm text-muted-foreground">
						<p>
							<span>
								Start{isStarted ? 'ed' : 'ing'}
								{timeAgo(timing.startTime)} ({formatDate(timing.startTime)})
							</span>
							{#if timing.hasStartAdjustment && timing.originalStartTime}
								<span class="ml-1 text-xs">
									(was {formatDate(timing.originalStartTime)})
								</span>
							{/if}
						</p>
						<p>
							<span>
								End{isEnded ? 'ed' : 's'}
								{timeAgo(timing.endTime)} ({formatDate(timing.endTime)})
							</span>
							{#if timing.endShiftSeconds !== null && Math.abs(timing.endShiftSeconds) >= 60 && timing.originalEndTime}
								<span class="ml-1 text-xs">
									(was {formatDate(timing.originalEndTime)})
								</span>
							{:else if timing.endTimeDerivedFromModifier}
								<span class="ml-1 text-xs">(estimated from duration modifier)</span>
							{/if}
							<span class="ml-2">
								Duration: {formatDuration(
									timing.actualDurationSeconds,
								)}{#if timing.hasDurationAdjustment && timing.originalDurationSeconds > 0}
									<span class="text-xs">
										(base {formatDuration(timing.originalDurationSeconds)})
									</span>
								{/if}
							</span>
							<span class="ml-2">ID: {event.id.toLocaleString()}</span>
						</p>
					</div>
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
											{@render resourceGoalBars(resourceGroup.Resources)}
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
										{@render resourceGoalBars(resourceGroup.Resources)}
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
						{@const duration = (event.completeTime.getTime() - timing.startTime.getTime()) / 1000}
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
									{#each event.logs as log (`${log.time}|${log.userName}|${log.itemId}`)}
										<li>
											<span class="text-foreground">{log.userName || 'Unknown'}</span>
											used {describeWorldEventItemLog(log)}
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
			{/each}
		</Card.Content>
	</Card.Root>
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
