import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { db, query } from '$lib/server/db';
import { schema } from '$lib/server/db/schema';
import { desc, inArray, sql } from 'drizzle-orm';
import isEqual from 'lodash/isEqual';

export const GET: RequestHandler = async () => {
	const result = await query.getWorldEvents();
	return json(result);
};

export const POST: RequestHandler = async ({ request }) => {
	const rawJson = await request.json();
	const submitterId: number = rawJson.submitterId;
	const data = rawJson.data;

	const conflictLast = await db
		.selectDistinct({ submissionId: schema.territoryConflictLog.submissionId })
		.from(schema.territoryConflictLog)
		.orderBy(desc(schema.territoryConflictLog.submissionId))
		.limit(1);

	const conflictLastSubmissionId = conflictLast[0]?.submissionId ?? 0;

	// Territory conflict log
	if (data?.factions) {
		interface Contest {
			factionId: number;
			targetFactionId: number;
			territoryId: number;
			type: string;
			time: Date;
			submitterId: number;
			submissionId: number;
		}

		const transformedContests: Contest[] = [];
		for (const faction of data.factions) {
			const factionId = faction.FactionId;
			for (const contest of faction.RecentContests ?? []) {
				transformedContests.push({
					factionId,
					targetFactionId: contest.TargetFactionId,
					territoryId: contest.LocationId,
					type: contest.Type,
					time: new Date(contest.Time),
					submitterId,
					submissionId: conflictLastSubmissionId + 1,
				});
			}
		}

		if (transformedContests.length > 0) {
			await db
				.insert(schema.territoryConflictLog)
				.values(transformedContests)
				.onConflictDoUpdate({
					target: [
						schema.territoryConflictLog.factionId,
						schema.territoryConflictLog.targetFactionId,
						schema.territoryConflictLog.territoryId,
						schema.territoryConflictLog.type,
						schema.territoryConflictLog.time,
					],
					set: { updatedAt: sql`now()` },
				});
			console.log(`territoryConflictLog: inserted ${transformedContests.length} rows`);
		}
	}

	// World events/missions
	if (data?.events && Array.isArray(data.events)) {
		interface WorldEvent {
			id: number;
			name: string;
			type: string;
			rawObjectives: any[];
			objectives: string;
			description: string | null;
			imageId: number;
			startTime: Date;
			endTime: Date;
			completeTime: Date | null;
			completedFactions: number[];
			progress: any[];
			progressHistory: Array<{ date: string; submitterId: number; progress: any[] }>;
			rewards: any[];
			rewardBuff: string;
			rewardBuffAmount: number;
			rewardBuffHours: number;
			rewardMultiplier: number;
			durationModifier: number;
			originalDurationSeconds: number;
			eventType: string;
			allianceId: number;
			submitterId: number;
		}

		const eventIds = data.events.map((event: any) => event.Id);
		const previousEvents = await db
			.select()
			.from(schema.worldEvent)
			.where(inArray(schema.worldEvent.id, eventIds));
		const previousEventsMap = new Map(previousEvents.map((event) => [event.id, event]));
		console.log(`worldEvent: fetched ${previousEvents.length} previous events from database`);

		const transformedEvents: WorldEvent[] = [];

		for (const event of data.events) {
			const completeTime = event.CompleteTime != null ? new Date(event.CompleteTime) : null;
			const progressHistory: Array<{ date: string; submitterId: number; progress: any[] }> = [];
			if (previousEventsMap.has(event.Id)) {
				// console.log(`worldEvent: previous event found for event ${event.Id}`);
				const previousEvent = previousEventsMap.get(event.Id);
				if (event.Progress && !isEqual(event.Progress, previousEvent?.progress)) {
					progressHistory.push({
						date: previousEvent?.updatedAt?.toISOString() ?? new Date().toISOString(),
						submitterId,
						progress: previousEvent?.progress ?? [],
					});
					console.log(
						`worldEvent: progress changed for event ${event.Id}, added to progressHistory`,
					);
				}
				if (previousEvent) {
					progressHistory.push(
						...previousEvent.progressHistory.toSorted(
							// Recent first
							(a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
						),
					);
				}
			}

			transformedEvents.push({
				id: event.Id,
				name: event.Name ?? '',
				type: event.Type ?? '',
				rawObjectives: event.RawObjectives ?? {},
				objectives: event.Objectives ?? '',
				description: event.Description ?? null,
				imageId: event.ImageId ?? 0,
				startTime: new Date(event.StartTime),
				endTime: new Date(event.EndTime),
				completeTime,
				completedFactions: Array.isArray(event.CompletedFactions) ? event.CompletedFactions : [],
				progress: event.Progress ?? [],
				progressHistory,
				rewards: event.Rewards ?? [],
				rewardBuff: event.RewardBuff ?? '',
				rewardBuffAmount: event.RewardBuffAmount ?? 0,
				rewardBuffHours: event.RewardBuffHours ?? 0,
				rewardMultiplier: event.RewardMultiplier ?? 0,
				durationModifier: event.DurationModifier ?? 0,
				originalDurationSeconds: event.OriginalDurationSeconds ?? 0,
				eventType: event.EventType ?? '',
				allianceId: event.AllianceId ?? 0,
				submitterId,
			});
		}

		if (transformedEvents.length > 0) {
			await db
				.insert(schema.worldEvent)
				.values(transformedEvents)
				.onConflictDoUpdate({
					target: schema.worldEvent.id,
					set: {
						updatedAt: sql`now()`,
						startTime: sql`excluded.start_time`,
						completeTime: sql`excluded.complete_time`,
						endTime: sql`excluded.end_time`,
						completedFactions: sql`excluded.completed_factions`,
						progress: sql`excluded.progress`,
						progressHistory: sql`excluded.progress_history`,
						rewardBuff: sql`excluded.reward_buff`,
						rewardBuffAmount: sql`excluded.reward_buff_amount`,
						rewardBuffHours: sql`excluded.reward_buff_hours`,
						rewardMultiplier: sql`excluded.reward_multiplier`,
						durationModifier: sql`excluded.duration_modifier`,
						originalDurationSeconds: sql`excluded.original_duration_seconds`,
					},
				});
			console.log(`worldEvent: inserted/updated ${transformedEvents.length} rows`);
		}
	}

	return json({ success: true });
};
