import { r as __toESM } from "../../../../chunks/rolldown-runtime.js";
import { t as query } from "../../../../chunks/db.js";
import { a as isRecord$1, c as parseOptionalInt, i as isNonEmptyString, o as isSafeInt, s as parseJsonBody, t as INGEST_LOCK_IDS, u as parseValidDate } from "../../../../chunks/api-security.js";
import { k as schema, s as getLatestWorldItems } from "../../../../chunks/game-data.js";
import { t as require_isEqual } from "../../../../chunks/isEqual.js";
import { c as normalizeWorldMapResource, o as normalizeFactionIds } from "../../../../chunks/world-event-resources.js";
import { a as normalizeWorldItemType, i as mergeWorldEventLogs, t as computeOriginalTimingBounds } from "../../../../chunks/world-event-timing.js";
import { A as sql, r as desc, t as db, u as inArray } from "../../../../chunks/client.js";
// src/lib/server/world-event-progress.ts
var import_isEqual = /* @__PURE__ */ __toESM(require_isEqual(), 1);
function buildWorldEventProgressHistory({ incomingProgress, incomingResourceProgress, incomingCompleteTime, previousEvent, submitterId }) {
	if (!previousEvent) return [];
	const progressHistory = [];
	const isCompleted = incomingCompleteTime !== null || previousEvent.completeTime !== null;
	const previousResourceProgress = previousEvent.resourceProgress ?? [];
	const progressChanged = Boolean(incomingProgress && !(0, import_isEqual.default)(incomingProgress, previousEvent.progress));
	const resourceProgressChanged = incomingResourceProgress !== void 0 && incomingResourceProgress !== null && !(0, import_isEqual.default)(incomingResourceProgress, previousResourceProgress);
	if (!isCompleted && (progressChanged || resourceProgressChanged)) {
		const entry = {
			date: previousEvent.updatedAt?.toISOString() ?? (/* @__PURE__ */ new Date()).toISOString(),
			submitterId,
			progress: previousEvent.progress ?? []
		};
		if (previousResourceProgress.length > 0) entry.resourceProgress = previousResourceProgress;
		progressHistory.push(entry);
	}
	progressHistory.push(...previousEvent.progressHistory.toSorted((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
	return progressHistory;
}
function isRecord(val) {
	return val !== null && typeof val === "object" && !Array.isArray(val);
}
function parseFactionIdList(rawList, rawString) {
	const ids = /* @__PURE__ */ new Set();
	if (Array.isArray(rawList)) {
		for (const item of rawList) if (typeof item === "number" && Number.isInteger(item)) ids.add(item);
		else if (isRecord(item) && typeof item.Id === "number" && Number.isInteger(item.Id)) ids.add(item.Id);
	}
	if (ids.size === 0 && typeof rawString === "string" && rawString.trim().length > 0) for (const token of rawString.split(",")) {
		const trimmed = token.trim();
		if (/^\d+$/.test(trimmed)) ids.add(Number(trimmed));
	}
	return ids.size > 0 ? Array.from(ids).sort((a, b) => a - b) : null;
}
function parseRequiredResources(rawRequired, rawResourcesString) {
	const merged = /* @__PURE__ */ new Map();
	const addResource = (rawRes, rawCount) => {
		const resource = normalizeWorldMapResource(rawRes);
		const goal = typeof rawCount === "number" ? rawCount : Number(rawCount);
		if (!resource || !Number.isFinite(goal) || goal < 0) return;
		const existing = merged.get(resource);
		merged.set(resource, existing !== void 0 ? Math.max(existing, goal) : goal);
	};
	if (Array.isArray(rawRequired)) for (const entry of rawRequired) {
		if (!isRecord(entry)) continue;
		addResource(entry.Resource, entry.Count);
	}
	if (merged.size === 0 && typeof rawResourcesString === "string" && rawResourcesString.trim().length > 0) for (const part of rawResourcesString.split(",")) {
		const [resPart, countPart] = part.split(":");
		if (resPart && countPart !== void 0) addResource(resPart, countPart);
	}
	return Array.from(merged.entries()).map(([resource, goal]) => ({
		resource,
		goal
	}));
}
function extractResourceObjectives(rawObjectives) {
	const list = Array.isArray(rawObjectives) ? rawObjectives : isRecord(rawObjectives) ? [rawObjectives] : [];
	const parsed = [];
	for (const obj of list) {
		if (!isRecord(obj)) continue;
		const rawType = typeof obj.Type === "string" ? obj.Type : typeof obj._type === "string" ? obj._type : "";
		const isPossessResource = rawType === "WorldEventPossessResourceObjective" || rawType.endsWith(".WorldEventPossessResourceObjective");
		const hasResourceFields = Array.isArray(obj.RequiredResources) || typeof obj.ResourcesString === "string";
		if (!isPossessResource && !hasResourceFields) continue;
		const requiredResources = parseRequiredResources(obj.RequiredResources, obj.ResourcesString);
		if (requiredResources.length === 0) continue;
		parsed.push({
			appliedFactionIds: parseFactionIdList(obj.AppliedFactions, obj.AppliedFactionsString),
			combined: Boolean(obj.Combined),
			requiredResources
		});
	}
	return parsed;
}
function parseFactionResources(factions) {
	const byFaction = /* @__PURE__ */ new Map();
	if (!Array.isArray(factions)) return byFaction;
	for (const faction of factions) {
		if (!isRecord(faction) || typeof faction.FactionId !== "number") continue;
		if (!Array.isArray(faction.Resources)) continue;
		const resMap = /* @__PURE__ */ new Map();
		for (const entry of faction.Resources) {
			if (!isRecord(entry)) continue;
			const resource = normalizeWorldMapResource(entry.Resource);
			if (!resource) continue;
			if (typeof entry.Current === "number" && Number.isFinite(entry.Current)) resMap.set(resource, entry.Current);
		}
		if (resMap.size > 0 || faction.Resources.length === 0) byFaction.set(faction.FactionId, resMap);
	}
	return byFaction;
}
function parseAlliances(alliances) {
	const byAlliance = /* @__PURE__ */ new Map();
	if (!Array.isArray(alliances)) return byAlliance;
	for (const alliance of alliances) {
		if (!isRecord(alliance) || typeof alliance.Id !== "number") continue;
		const ids = parseFactionIdList(alliance.FactionIds ?? alliance.MemberFactions, void 0);
		if (ids && ids.length > 0) byAlliance.set(alliance.Id, ids);
	}
	return byAlliance;
}
/**
* Computes per-resource progress groups for a world event using current faction resource counts.
* Returns `null` when the payload has no faction resource data (so callers preserve prior state),
* or `[]` when the event has no possess-resource objectives.
*/
function computeWorldEventResourceProgress({ rawObjectives, eventProgress, allianceId, factionResources, alliances }) {
	const objectives = extractResourceObjectives(rawObjectives);
	if (objectives.length === 0) return [];
	if (factionResources.size === 0) return null;
	const groups = [];
	const seenGroupKeys = /* @__PURE__ */ new Set();
	const addGroup = (rawIds) => {
		const normalized = normalizeFactionIds(rawIds);
		if (normalized.length === 0) return;
		const key = normalized.join(",");
		if (seenGroupKeys.has(key)) return;
		seenGroupKeys.add(key);
		groups.push(normalized);
	};
	if (Array.isArray(eventProgress)) for (const entry of eventProgress) {
		if (!isRecord(entry)) continue;
		addGroup(normalizeFactionIds(entry.FactionIds));
	}
	if (groups.length === 0 && allianceId > 0) {
		const allianceFactions = alliances.get(allianceId);
		if (allianceFactions && allianceFactions.length > 0) addGroup(allianceFactions);
	}
	if (groups.length === 0) for (const obj of objectives) {
		if (!obj.appliedFactionIds || obj.appliedFactionIds.length === 0) continue;
		if (obj.combined) addGroup(obj.appliedFactionIds);
		else for (const fid of obj.appliedFactionIds) addGroup([fid]);
	}
	if (groups.length === 0) return null;
	const results = [];
	let missingFactionData = false;
	for (const factionIds of groups) {
		if (!factionIds.every((fid) => factionResources.has(fid))) {
			missingFactionData = true;
			continue;
		}
		let matching = objectives.filter((obj) => obj.appliedFactionIds !== null && factionIds.every((fid) => obj.appliedFactionIds.includes(fid)));
		if (matching.length === 0) matching = objectives.filter((obj) => obj.appliedFactionIds === null || allianceId > 0);
		const requiredByResource = /* @__PURE__ */ new Map();
		for (const obj of matching) for (const req of obj.requiredResources) {
			const existing = requiredByResource.get(req.resource);
			requiredByResource.set(req.resource, existing !== void 0 ? Math.max(existing, req.goal) : req.goal);
		}
		if (requiredByResource.size === 0) continue;
		const resources = [];
		for (const [resource, goal] of requiredByResource) {
			let current = 0;
			for (const fid of factionIds) current += factionResources.get(fid)?.get(resource) ?? 0;
			resources.push({
				Resource: resource,
				Current: current,
				Goal: goal
			});
		}
		results.push({
			FactionIds: factionIds,
			Resources: resources
		});
	}
	if (results.length === 0 && missingFactionData) return null;
	return results;
}
// src/routes/api/world-map-data/+server.ts
var GET = async () => {
	const result = await query.getWorldEvents();
	return Response.json(result);
};
var POST = async ({ request }) => {
	const parsed = await parseJsonBody(request);
	if (!parsed.ok) return parsed.response;
	const rawJson = parsed.data;
	if (!isRecord$1(rawJson) || !isRecord$1(rawJson.data)) return Response.json({
		success: false,
		message: "Invalid world map payload."
	}, { status: 400 });
	const submitterId = parseOptionalInt(rawJson.submitterId) ?? -1;
	const data = rawJson.data;
	const rawContests = [];
	if (data.factions !== void 0 && data.factions !== null) {
		if (!Array.isArray(data.factions)) return Response.json({
			success: false,
			message: "Invalid factions array."
		}, { status: 400 });
		for (const faction of data.factions) {
			if (!isRecord$1(faction) || !isSafeInt(faction.FactionId)) return Response.json({
				success: false,
				message: "Invalid faction entry."
			}, { status: 400 });
			const factionId = faction.FactionId;
			const recentContests = faction.RecentContests ?? [];
			if (!Array.isArray(recentContests)) return Response.json({
				success: false,
				message: "Invalid RecentContests array."
			}, { status: 400 });
			for (const contest of recentContests) {
				if (!isRecord$1(contest) || !isSafeInt(contest.TargetFactionId) || !isSafeInt(contest.LocationId) || !isNonEmptyString(contest.Type)) return Response.json({
					success: false,
					message: "Invalid contest entry."
				}, { status: 400 });
				const contestTime = parseValidDate(contest.Time);
				if (!contestTime) return Response.json({
					success: false,
					message: "Invalid contest timestamp."
				}, { status: 400 });
				rawContests.push({
					factionId,
					targetFactionId: contest.TargetFactionId,
					territoryId: contest.LocationId,
					type: contest.Type,
					time: contestTime,
					submitterId
				});
			}
		}
	}
	const factionResources = parseFactionResources(data.factions);
	const alliances = parseAlliances(data.alliances);
	const parseEventLogs = (rawLogs) => {
		if (!Array.isArray(rawLogs)) return [];
		const out = [];
		for (const entry of rawLogs) {
			if (!isRecord$1(entry) || !isSafeInt(entry.ItemId)) continue;
			const parsedTime = parseValidDate(entry.Time);
			if (!parsedTime) continue;
			const itemObj = isRecord$1(entry.Item) ? entry.Item : null;
			const itemType = itemObj ? normalizeWorldItemType(itemObj.Type) : null;
			const itemName = itemObj && typeof itemObj.Name === "string" ? itemObj.Name : void 0;
			const itemAmount = itemObj && typeof itemObj.Amount === "number" && Number.isFinite(itemObj.Amount) ? itemObj.Amount : void 0;
			out.push({
				userName: typeof entry.UserName === "string" ? entry.UserName : "",
				itemId: entry.ItemId,
				time: parsedTime.toISOString(),
				...itemName !== void 0 ? { itemName } : {},
				...itemType !== null ? { itemType } : {},
				...itemAmount !== void 0 ? { itemAmount } : {}
			});
		}
		return out;
	};
	const parsedEvents = [];
	if (data.events !== void 0 && data.events !== null) {
		if (!Array.isArray(data.events)) return Response.json({
			success: false,
			message: "Invalid events array."
		}, { status: 400 });
		for (const event of data.events) {
			if (!isRecord$1(event) || !isSafeInt(event.Id)) return Response.json({
				success: false,
				message: "Invalid event entry."
			}, { status: 400 });
			const startTime = parseValidDate(event.StartTime);
			const endTime = parseValidDate(event.EndTime);
			if (!startTime || !endTime) return Response.json({
				success: false,
				message: `Invalid StartTime or EndTime for event ${event.Id}.`
			}, { status: 400 });
			let completeTime = null;
			if (event.CompleteTime !== void 0 && event.CompleteTime !== null) {
				completeTime = parseValidDate(event.CompleteTime);
				if (!completeTime) return Response.json({
					success: false,
					message: `Invalid CompleteTime for event ${event.Id}.`
				}, { status: 400 });
			}
			parsedEvents.push({
				id: event.Id,
				name: typeof event.Name === "string" ? event.Name : "",
				type: typeof event.Type === "string" ? event.Type : "",
				rawObjectives: Array.isArray(event.RawObjectives) ? event.RawObjectives : isRecord$1(event.RawObjectives) ? event.RawObjectives : [],
				objectives: typeof event.Objectives === "string" ? event.Objectives : "",
				description: typeof event.Description === "string" ? event.Description : null,
				imageId: typeof event.ImageId === "number" ? event.ImageId : 0,
				startTime,
				endTime,
				completeTime,
				completedFactions: Array.isArray(event.CompletedFactions) ? event.CompletedFactions : [],
				progress: Array.isArray(event.Progress) ? event.Progress : [],
				rewards: Array.isArray(event.Rewards) ? event.Rewards : [],
				rewardBuff: typeof event.RewardBuff === "string" ? event.RewardBuff : "",
				rewardBuffAmount: typeof event.RewardBuffAmount === "number" ? event.RewardBuffAmount : 0,
				rewardBuffHours: typeof event.RewardBuffHours === "number" ? event.RewardBuffHours : 0,
				rewardModifier: typeof event.RewardModifier === "number" ? Math.trunc(event.RewardModifier) : 0,
				rewardMultiplier: typeof event.RewardMultiplier === "number" ? event.RewardMultiplier : 0,
				durationModifier: typeof event.DurationModifier === "number" ? event.DurationModifier : 0,
				originalDurationSeconds: typeof event.OriginalDurationSeconds === "number" ? event.OriginalDurationSeconds : 0,
				logs: parseEventLogs(event.Logs),
				eventType: typeof event.EventType === "string" ? event.EventType : "",
				allianceId: typeof event.AllianceId === "number" ? event.AllianceId : 0,
				submitterId
			});
		}
	}
	if (parsedEvents.some((e) => e.logs.some((log) => log.itemType === void 0 || log.itemAmount === void 0))) {
		const worldItems = await getLatestWorldItems();
		if (worldItems.size > 0) for (const event of parsedEvents) event.logs = event.logs.map((log) => {
			const item = worldItems.get(log.itemId);
			if (!item) return log;
			const resolvedType = log.itemType ?? normalizeWorldItemType(item.Type);
			const resolvedName = log.itemName ?? (typeof item.Name === "string" ? item.Name : void 0);
			const resolvedAmount = log.itemAmount ?? (typeof item.Amount === "number" && Number.isFinite(item.Amount) ? item.Amount : void 0);
			return {
				...log,
				...resolvedName !== void 0 ? { itemName: resolvedName } : {},
				...resolvedType !== null ? { itemType: resolvedType } : {},
				...resolvedAmount !== void 0 ? { itemAmount: resolvedAmount } : {}
			};
		});
	}
	await db.transaction(async (tx) => {
		await tx.execute(sql`SELECT pg_advisory_xact_lock(${INGEST_LOCK_IDS.WORLD_MAP_DATA})`);
		if (rawContests.length > 0) {
			const nextSubmissionId = ((await tx.selectDistinct({ submissionId: schema.territoryConflictLog.submissionId }).from(schema.territoryConflictLog).orderBy(desc(schema.territoryConflictLog.submissionId)).limit(1))[0]?.submissionId ?? 0) + 1;
			const transformedContests = rawContests.map((contest) => ({
				...contest,
				submissionId: nextSubmissionId
			}));
			await tx.insert(schema.territoryConflictLog).values(transformedContests).onConflictDoUpdate({
				target: [
					schema.territoryConflictLog.factionId,
					schema.territoryConflictLog.targetFactionId,
					schema.territoryConflictLog.territoryId,
					schema.territoryConflictLog.type,
					schema.territoryConflictLog.time
				],
				set: { updatedAt: sql`now()` }
			});
		}
		if (parsedEvents.length > 0) {
			const eventIds = parsedEvents.map((e) => e.id);
			const previousEvents = await tx.select().from(schema.worldEvent).where(inArray(schema.worldEvent.id, eventIds));
			const previousEventsMap = new Map(previousEvents.map((event) => [event.id, event]));
			const transformedEvents = parsedEvents.map((event) => {
				const previousEvent = previousEventsMap.get(event.id);
				const previousResourceProgress = previousEvent?.resourceProgress ?? [];
				const wasAlreadyCompleted = previousEvent !== void 0 && previousEvent.completeTime !== null;
				const rawObjectivesForCalc = Array.isArray(event.rawObjectives) && event.rawObjectives.length > 0 ? event.rawObjectives : previousEvent?.rawObjectives ?? event.rawObjectives;
				const computedResourceProgress = wasAlreadyCompleted ? null : computeWorldEventResourceProgress({
					rawObjectives: rawObjectivesForCalc,
					eventProgress: event.progress,
					allianceId: event.allianceId,
					factionResources,
					alliances
				});
				const resourceProgress = wasAlreadyCompleted ? previousResourceProgress : computedResourceProgress ?? previousResourceProgress;
				const progressHistory = buildWorldEventProgressHistory({
					incomingProgress: event.progress,
					incomingResourceProgress: computedResourceProgress,
					incomingCompleteTime: event.completeTime,
					previousEvent,
					submitterId
				});
				const mergedLogs = mergeWorldEventLogs(event.logs, previousEvent?.logs);
				const { originalStartTime, originalEndTime } = computeOriginalTimingBounds({
					startTime: event.startTime,
					originalDurationSeconds: event.originalDurationSeconds,
					mergedLogs,
					previousOriginalStartTime: previousEvent?.originalStartTime,
					previousOriginalEndTime: previousEvent?.originalEndTime
				});
				return {
					...event,
					originalStartTime,
					originalEndTime,
					logs: mergedLogs,
					resourceProgress,
					progressHistory
				};
			});
			await tx.insert(schema.worldEvent).values(transformedEvents).onConflictDoUpdate({
				target: schema.worldEvent.id,
				set: {
					updatedAt: sql`now()`,
					startTime: sql`excluded.start_time`,
					endTime: sql`excluded.end_time`,
					originalStartTime: sql`excluded.original_start_time`,
					originalEndTime: sql`excluded.original_end_time`,
					completeTime: sql`excluded.complete_time`,
					completedFactions: sql`excluded.completed_factions`,
					progress: sql`excluded.progress`,
					resourceProgress: sql`excluded.resource_progress`,
					progressHistory: sql`excluded.progress_history`,
					rewardBuff: sql`excluded.reward_buff`,
					rewardBuffAmount: sql`excluded.reward_buff_amount`,
					rewardBuffHours: sql`excluded.reward_buff_hours`,
					rewardModifier: sql`excluded.reward_modifier`,
					rewardMultiplier: sql`excluded.reward_multiplier`,
					durationModifier: sql`excluded.duration_modifier`,
					originalDurationSeconds: sql`excluded.original_duration_seconds`,
					logs: sql`excluded.logs`
				}
			});
		}
	});
	return Response.json({ success: true });
};
export { GET, POST };

//# sourceMappingURL=_server.ts.js.map