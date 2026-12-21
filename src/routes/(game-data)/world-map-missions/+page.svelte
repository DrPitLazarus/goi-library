<script lang="ts">
	import { page } from '$app/state';
	import { diamondSymbol, factionNames, formatDate, formatDuration, timeAgo } from '#lib/shared.ts';

	import * as Card from '#lib/components/ui/card/index.ts';
	import { Progress } from '#lib/components/ui/progress/index.ts';

	let { data } = $props();
	let title = $derived(page.data.title);
	let updatedAt = $derived(data.worldEvents.results[0]?.updatedAt ?? null);
</script>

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
				{@const isStarted = event.startTime <= new Date()}
				{@const isEnded = event.endTime <= new Date()}
				{@const isEventTypeAllianceGoal = event.eventType === 'AllianceGoal'}
				<div class="event-entry">
					<h3 class="event-name">
						{isEventTypeAllianceGoal ? `${diamondSymbol} ${event.name}` : `${event.name}`}
					</h3>
					<p class="event-objectives">
						{event.objectives}{#if !event.objectives.trim().endsWith('.')}.{/if}
					</p>
					<p class="event-time">
						<span class="text-yellow-900">
							Start{isStarted ? 'ed' : 'ing'}
							{timeAgo(event.startTime)}, End{isEnded ? 'ed' : 's'}
							{timeAgo(event.endTime)} ({formatDate(event.startTime)} to {formatDate(
								event.endTime,
							)}) ID: {event.id.toLocaleString()}
						</span>
					</p>
					{#if event.completeTime === null && isStarted && event.progress.length > 0 && event.type !== 'WorldEventControlLocationsAtEndObjective'}
						<div class="event-progress">
							{#each event.progress as faction}
								{@const current = faction?.Current ?? 2}
								{@const goal = faction?.Goal ?? 100}
								{@const percent = (current / goal) * 100}
								{@const factions = faction.FactionIds.map((id: number) => factionNames[id]).join(
									', ',
								)}
								<p>
									Progress: {current.toLocaleString()} / {goal.toLocaleString()}
									{Math.floor(percent)}%
								</p>
								<Progress value={percent} class="w-75" />
								{#if event.progress.length > 1}
									<p>Faction{faction.FactionIds.length > 1 ? 's' : ''}: {factions}</p>
								{/if}
							{/each}
							<!-- <pre>{JSON.stringify(event.progress, null, 2)}</pre> -->
						</div>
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
												{@const percent = (current / goal) * 100}
												{@const factions = faction.FactionIds.map(
													(id: number) => factionNames[id],
												).join(', ')}
												<p>
													{current.toLocaleString()} / {goal.toLocaleString()}
													{Math.floor(percent)}%
												</p>
												<Progress value={percent} class="w-75" />
												{#if history.progress.length > 1}
													<p>Faction{faction.FactionIds.length > 1 ? 's' : ''}: {factions}</p>
												{/if}
											{/each}
											<span class="text-yellow-900">
												{timeAgo(new Date(history.date))} ({formatDate(new Date(history.date))})
											</span>
											<!-- <pre>{JSON.stringify(history.progress, null, 2)}</pre> -->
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
