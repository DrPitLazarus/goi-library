import type { RequestHandler } from './$types';
import { db, query } from '#lib/server/db/index.ts';
import {
	INGEST_LOCK_IDS,
	isNonEmptyString,
	isRecord,
	isSafeInt,
	parseJsonBody,
	parseOptionalInt,
	parseValidDate,
} from '#lib/server/api-security.ts';
import { schema } from '#lib/server/db/schema.ts';
import {
	buildWorldEventProgressHistory,
	computeWorldEventResourceProgress,
	parseAlliances,
	parseFactionResources,
} from '#lib/server/world-event-progress.ts';
import { desc, inArray, sql } from 'drizzle-orm';

export const GET: RequestHandler = async () => {
	const result = await query.getWorldEvents();
	return Response.json(result);
};

export const POST: RequestHandler = async ({ request }) => {
	const parsed = await parseJsonBody(request);
	if (!parsed.ok) return parsed.response;

	const rawJson = parsed.data;
	if (!isRecord(rawJson) || !isRecord(rawJson.data)) {
		return Response.json(
			{ success: false, message: 'Invalid world map payload.' },
			{ status: 400 },
		);
	}

	const submitterId = parseOptionalInt(rawJson.submitterId) ?? -1;
	const data = rawJson.data;

	const rawContests: Array<{
		factionId: number;
		targetFactionId: number;
		territoryId: number;
		type: string;
		time: Date;
		submitterId: number;
	}> = [];

	if (data.factions !== undefined && data.factions !== null) {
		if (!Array.isArray(data.factions)) {
			return Response.json({ success: false, message: 'Invalid factions array.' }, { status: 400 });
		}
		for (const faction of data.factions) {
			if (!isRecord(faction) || !isSafeInt(faction.FactionId)) {
				return Response.json(
					{ success: false, message: 'Invalid faction entry.' },
					{ status: 400 },
				);
			}
			const factionId = faction.FactionId;
			const recentContests = faction.RecentContests ?? [];
			if (!Array.isArray(recentContests)) {
				return Response.json(
					{ success: false, message: 'Invalid RecentContests array.' },
					{ status: 400 },
				);
			}
			for (const contest of recentContests) {
				if (
					!isRecord(contest) ||
					!isSafeInt(contest.TargetFactionId) ||
					!isSafeInt(contest.LocationId) ||
					!isNonEmptyString(contest.Type)
				) {
					return Response.json(
						{ success: false, message: 'Invalid contest entry.' },
						{ status: 400 },
					);
				}
				const contestTime = parseValidDate(contest.Time);
				if (!contestTime) {
					return Response.json(
						{ success: false, message: 'Invalid contest timestamp.' },
						{ status: 400 },
					);
				}
				rawContests.push({
					factionId,
					targetFactionId: contest.TargetFactionId,
					territoryId: contest.LocationId,
					type: contest.Type,
					time: contestTime,
					submitterId,
				});
			}
		}
	}

	interface ParsedWorldEvent {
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

	const factionResources = parseFactionResources(data.factions);
	const alliances = parseAlliances(data.alliances);

	const parsedEvents: ParsedWorldEvent[] = [];
	if (data.events !== undefined && data.events !== null) {
		if (!Array.isArray(data.events)) {
			return Response.json({ success: false, message: 'Invalid events array.' }, { status: 400 });
		}
		for (const event of data.events) {
			if (!isRecord(event) || !isSafeInt(event.Id)) {
				return Response.json({ success: false, message: 'Invalid event entry.' }, { status: 400 });
			}
			const startTime = parseValidDate(event.StartTime);
			const endTime = parseValidDate(event.EndTime);
			if (!startTime || !endTime) {
				return Response.json(
					{ success: false, message: `Invalid StartTime or EndTime for event ${event.Id}.` },
					{ status: 400 },
				);
			}
			let completeTime: Date | null = null;
			if (event.CompleteTime !== undefined && event.CompleteTime !== null) {
				completeTime = parseValidDate(event.CompleteTime);
				if (!completeTime) {
					return Response.json(
						{ success: false, message: `Invalid CompleteTime for event ${event.Id}.` },
						{ status: 400 },
					);
				}
			}

			parsedEvents.push({
				id: event.Id,
				name: typeof event.Name === 'string' ? event.Name : '',
				type: typeof event.Type === 'string' ? event.Type : '',
				rawObjectives: Array.isArray(event.RawObjectives)
					? event.RawObjectives
					: isRecord(event.RawObjectives)
						? (event.RawObjectives as any)
						: [],
				objectives: typeof event.Objectives === 'string' ? event.Objectives : '',
				description: typeof event.Description === 'string' ? event.Description : null,
				imageId: typeof event.ImageId === 'number' ? event.ImageId : 0,
				startTime,
				endTime,
				completeTime,
				completedFactions: Array.isArray(event.CompletedFactions) ? event.CompletedFactions : [],
				progress: Array.isArray(event.Progress) ? event.Progress : [],
				rewards: Array.isArray(event.Rewards) ? event.Rewards : [],
				rewardBuff: typeof event.RewardBuff === 'string' ? event.RewardBuff : '',
				rewardBuffAmount: typeof event.RewardBuffAmount === 'number' ? event.RewardBuffAmount : 0,
				rewardBuffHours: typeof event.RewardBuffHours === 'number' ? event.RewardBuffHours : 0,
				rewardMultiplier: typeof event.RewardMultiplier === 'number' ? event.RewardMultiplier : 0,
				durationModifier: typeof event.DurationModifier === 'number' ? event.DurationModifier : 0,
				originalDurationSeconds:
					typeof event.OriginalDurationSeconds === 'number' ? event.OriginalDurationSeconds : 0,
				eventType: typeof event.EventType === 'string' ? event.EventType : '',
				allianceId: typeof event.AllianceId === 'number' ? event.AllianceId : 0,
				submitterId,
			});
		}
	}

	await db.transaction(async (tx) => {
		await tx.execute(sql`SELECT pg_advisory_xact_lock(${INGEST_LOCK_IDS.WORLD_MAP_DATA})`);

		if (rawContests.length > 0) {
			const conflictLast = await tx
				.selectDistinct({ submissionId: schema.territoryConflictLog.submissionId })
				.from(schema.territoryConflictLog)
				.orderBy(desc(schema.territoryConflictLog.submissionId))
				.limit(1);

			const nextSubmissionId = (conflictLast[0]?.submissionId ?? 0) + 1;
			const transformedContests = rawContests.map((contest) => ({
				...contest,
				submissionId: nextSubmissionId,
			}));

			await tx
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
		}

		if (parsedEvents.length > 0) {
			const eventIds = parsedEvents.map((e) => e.id);
			const previousEvents = await tx
				.select()
				.from(schema.worldEvent)
				.where(inArray(schema.worldEvent.id, eventIds));
			const previousEventsMap = new Map(previousEvents.map((event) => [event.id, event]));

			const transformedEvents = parsedEvents.map((event) => {
				const previousEvent = previousEventsMap.get(event.id);
				const previousResourceProgress = previousEvent?.resourceProgress ?? [];
				const wasAlreadyCompleted =
					previousEvent !== undefined && previousEvent.completeTime !== null;

				const rawObjectivesForCalc =
					Array.isArray(event.rawObjectives) && event.rawObjectives.length > 0
						? event.rawObjectives
						: (previousEvent?.rawObjectives ?? event.rawObjectives);

				const computedResourceProgress = wasAlreadyCompleted
					? null
					: computeWorldEventResourceProgress({
							rawObjectives: rawObjectivesForCalc,
							eventProgress: event.progress,
							allianceId: event.allianceId,
							factionResources,
							alliances,
						});

				const resourceProgress = wasAlreadyCompleted
					? previousResourceProgress
					: (computedResourceProgress ?? previousResourceProgress);

				const progressHistory = buildWorldEventProgressHistory({
					incomingProgress: event.progress,
					incomingResourceProgress: computedResourceProgress,
					incomingCompleteTime: event.completeTime,
					previousEvent,
					submitterId,
				});

				return {
					...event,
					resourceProgress,
					progressHistory,
				};
			});

			await tx
				.insert(schema.worldEvent)
				.values(transformedEvents)
				.onConflictDoUpdate({
					target: schema.worldEvent.id,
					set: {
						updatedAt: sql`now()`,
						startTime: sql`excluded.start_time`,
						completeTime: sql`excluded.complete_time`,
						completedFactions: sql`excluded.completed_factions`,
						progress: sql`excluded.progress`,
						resourceProgress: sql`excluded.resource_progress`,
						progressHistory: sql`excluded.progress_history`,
						rewardBuff: sql`excluded.reward_buff`,
						rewardBuffAmount: sql`excluded.reward_buff_amount`,
						rewardBuffHours: sql`excluded.reward_buff_hours`,
						rewardMultiplier: sql`excluded.reward_multiplier`,
						durationModifier: sql`excluded.duration_modifier`,
						originalDurationSeconds: sql`excluded.original_duration_seconds`,
					},
				});
		}
	});

	return Response.json({ success: true });
};
