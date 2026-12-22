// src/lib/world-event-resources.ts
var WORLD_MAP_RESOURCES = [
	"WATER",
	"FARMS",
	"MINE",
	"OIL",
	"LUMBER",
	"MEDICINE"
];
var worldMapResourceNames = {
	WATER: "Water",
	FARMS: "Farms",
	MINE: "Mine",
	OIL: "Oil",
	LUMBER: "Lumber",
	MEDICINE: "Medicine"
};
function normalizeWorldMapResource(raw) {
	if (typeof raw === "number" && Number.isInteger(raw)) return WORLD_MAP_RESOURCES[raw] ?? null;
	if (typeof raw === "string") {
		const normalized = raw.trim().toUpperCase();
		if (WORLD_MAP_RESOURCES.includes(normalized)) return normalized;
	}
	return null;
}
function formatWorldMapResourceName(resource) {
	const normalized = normalizeWorldMapResource(resource);
	if (normalized) return worldMapResourceNames[normalized];
	if (!resource) return "";
	return resource.charAt(0).toUpperCase() + resource.slice(1).toLowerCase();
}
function normalizeFactionIds(ids) {
	if (!Array.isArray(ids)) return [];
	const unique = /* @__PURE__ */ new Set();
	for (const entry of ids) if (typeof entry === "number" && Number.isInteger(entry)) unique.add(entry);
	return Array.from(unique).sort((a, b) => a - b);
}
function findMatchingResourceGroup(groups, factionIds) {
	if (!groups || groups.length === 0) return null;
	const target = normalizeFactionIds(factionIds);
	if (target.length === 0) return null;
	const targetKey = target.join(",");
	return groups.find((group) => normalizeFactionIds(group.FactionIds).join(",") === targetKey) ?? null;
}
// src/lib/world-event-timing.ts
var WORLD_ITEM_TYPES = [
	"UserEffortBuff",
	"AddLocationEffort",
	"SoakLocationEffort",
	"ReduceEventActivateTime",
	"AddEventDuration",
	"AddEventReward"
];
/** Matches `Muse.Goi2.Entity.WorldEvent.DurationSigmoidScale` in Goi2.Entity.dll. */
var DURATION_SIGMOID_SCALE = 120;
/** Matches `Muse.Goi2.Entity.WorldEvent.RewardSigmoidScale` in Goi2.Entity.dll. */
var REWARD_SIGMOID_SCALE = 120;
/** Matches `Muse.Goi2.Entity.WorldEvent.RewardAffectScale` in Goi2.Entity.dll. */
var REWARD_AFFECT_SCALE = .31;
function normalizeWorldItemType(raw) {
	if (typeof raw === "number" && Number.isInteger(raw)) return WORLD_ITEM_TYPES[raw] ?? null;
	if (typeof raw === "string") {
		const trimmed = raw.trim();
		return WORLD_ITEM_TYPES.find((t) => t.toLowerCase() === trimmed.toLowerCase()) ?? null;
	}
	return null;
}
/**
* Matches `Muse.Goi2.Entity.WorldEvent.GetDurationMultiplier(int durationModifier)`.
* Returns 1.0 when modifier is 0, approaching 1.5 for positive values and 0.5 for negative values.
*/
function getWorldEventDurationMultiplier(durationModifier) {
	if (!Number.isFinite(durationModifier) || durationModifier === 0) return 1;
	return .5 + 1 / (1 + Math.exp(-durationModifier / DURATION_SIGMOID_SCALE));
}
/**
* Matches `Muse.Goi2.Entity.WorldEvent.GetRewardMultiplier(int rewardModifier)`.
* Returns 1.0 when modifier is 0, bounded within [0.845, 1.155].
*/
function getWorldEventRewardMultiplier(rewardModifier) {
	if (!Number.isFinite(rewardModifier) || rewardModifier === 0) return 1;
	return 1 + REWARD_AFFECT_SCALE * (1 / (1 + Math.exp(-rewardModifier / REWARD_SIGMOID_SCALE)) - .5);
}
/**
* Sums `ReduceEventActivateTime` log amounts in minutes.
* Positive values mean the start was moved earlier; negative values mean it was delayed.
*/
function getTotalStartReductionMinutes(logs) {
	if (!logs || logs.length === 0) return 0;
	let total = 0;
	for (const log of logs) if (log.itemType === "ReduceEventActivateTime" && typeof log.itemAmount === "number") {
		if (Number.isFinite(log.itemAmount)) total += log.itemAmount;
	}
	return total;
}
function mergeWorldEventLogs(incomingLogs, previousLogs) {
	const byKey = /* @__PURE__ */ new Map();
	const addLog = (entry) => {
		const timeMs = new Date(entry.time).getTime();
		const key = `${Number.isNaN(timeMs) ? entry.time : String(Math.floor(timeMs / 1e3))}|${entry.userName}|${entry.itemId}`;
		const existing = byKey.get(key);
		if (!existing) byKey.set(key, entry);
		else byKey.set(key, {
			...existing,
			itemName: entry.itemName ?? existing.itemName,
			itemType: entry.itemType ?? existing.itemType,
			itemAmount: entry.itemAmount ?? existing.itemAmount
		});
	};
	for (const log of previousLogs ?? []) addLog(log);
	for (const log of incomingLogs) addLog(log);
	return Array.from(byKey.values()).sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());
}
function computeOriginalTimingBounds(params) {
	const { startTime, originalDurationSeconds, mergedLogs, previousOriginalStartTime, previousOriginalEndTime } = params;
	const startReductionMinutes = getTotalStartReductionMinutes(mergedLogs);
	const inferredFromLogs = startReductionMinutes !== 0 ? new Date(startTime.getTime() + startReductionMinutes * 6e4) : null;
	let originalStartTime;
	if (inferredFromLogs && previousOriginalStartTime) originalStartTime = Math.abs(inferredFromLogs.getTime() - startTime.getTime()) >= Math.abs(previousOriginalStartTime.getTime() - startTime.getTime()) ? inferredFromLogs : previousOriginalStartTime;
	else originalStartTime = inferredFromLogs ?? previousOriginalStartTime ?? startTime;
	let originalEndTime = null;
	if (originalDurationSeconds > 0) originalEndTime = new Date(originalStartTime.getTime() + originalDurationSeconds * 1e3);
	else if (previousOriginalEndTime) originalEndTime = previousOriginalEndTime;
	return {
		originalStartTime,
		originalEndTime
	};
}
var SHIFT_THRESHOLD_SECONDS = 60;
var END_TIME_CONFIDENCE_TOLERANCE_SECONDS = 120;
function computeWorldEventTiming(event) {
	const startTime = event.startTime;
	const rawEndTime = event.endTime;
	const originalDurationSeconds = event.originalDurationSeconds > 0 ? event.originalDurationSeconds : 0;
	const durationMultiplier = getWorldEventDurationMultiplier(event.durationModifier);
	const expectedDurationSeconds = originalDurationSeconds > 0 ? Math.round(originalDurationSeconds * durationMultiplier) : null;
	const rawDurationSeconds = Math.max(0, Math.round((rawEndTime.getTime() - startTime.getTime()) / 1e3));
	const endTimeDerivedFromModifier = event.durationModifier !== 0 && originalDurationSeconds > 0 && expectedDurationSeconds !== null && Math.abs(rawDurationSeconds - originalDurationSeconds) < SHIFT_THRESHOLD_SECONDS && Math.abs(expectedDurationSeconds - originalDurationSeconds) >= SHIFT_THRESHOLD_SECONDS;
	const actualDurationSeconds = endTimeDerivedFromModifier && expectedDurationSeconds !== null ? expectedDurationSeconds : rawDurationSeconds;
	const endTime = endTimeDerivedFromModifier ? new Date(startTime.getTime() + actualDurationSeconds * 1e3) : rawEndTime;
	const loggedReductionMinutes = getTotalStartReductionMinutes(event.logs);
	const originalStartTime = event.originalStartTime ?? (loggedReductionMinutes !== 0 ? new Date(startTime.getTime() + loggedReductionMinutes * 6e4) : null);
	const originalEndTime = event.originalEndTime ?? (originalStartTime && originalDurationSeconds > 0 ? new Date(originalStartTime.getTime() + originalDurationSeconds * 1e3) : null);
	let startShiftSeconds = 0;
	if (originalStartTime) startShiftSeconds = Math.round((startTime.getTime() - originalStartTime.getTime()) / 1e3);
	else if (loggedReductionMinutes !== 0) startShiftSeconds = -Math.round(loggedReductionMinutes * 60);
	const durationDeltaSeconds = originalDurationSeconds > 0 ? actualDurationSeconds - originalDurationSeconds : null;
	const endShiftSeconds = originalEndTime ? Math.round((endTime.getTime() - originalEndTime.getTime()) / 1e3) : null;
	const rewardMultiplier = event.rewardMultiplier && event.rewardMultiplier > 0 ? event.rewardMultiplier : getWorldEventRewardMultiplier(event.rewardModifier ?? 0);
	const isEndTimeConfident = !endTimeDerivedFromModifier && (expectedDurationSeconds === null || Math.abs(rawDurationSeconds - expectedDurationSeconds) <= END_TIME_CONFIDENCE_TOLERANCE_SECONDS);
	return {
		startTime,
		endTime,
		originalStartTime,
		originalEndTime,
		startShiftSeconds,
		endShiftSeconds,
		actualDurationSeconds,
		originalDurationSeconds,
		durationMultiplier,
		expectedDurationSeconds,
		durationDeltaSeconds,
		endTimeDerivedFromModifier,
		isEndTimeConfident,
		rewardMultiplier,
		hasStartAdjustment: Math.abs(startShiftSeconds) >= SHIFT_THRESHOLD_SECONDS,
		hasDurationAdjustment: event.durationModifier !== 0 || durationDeltaSeconds !== null && Math.abs(durationDeltaSeconds) >= SHIFT_THRESHOLD_SECONDS,
		hasRewardAdjustment: (event.rewardModifier ?? 0) !== 0 || Math.abs(rewardMultiplier - 1) >= .005
	};
}
function describeWorldEventItemLog(log) {
	const name = log.itemName || `Item #${log.itemId}`;
	if (log.itemType === "ReduceEventActivateTime" && typeof log.itemAmount === "number") {
		if (log.itemAmount > 0) return `${name} (start ${log.itemAmount}m earlier)`;
		if (log.itemAmount < 0) return `${name} (delay start ${Math.abs(log.itemAmount)}m)`;
	}
	if (log.itemType === "AddEventDuration" && typeof log.itemAmount === "number") {
		if (log.itemAmount > 0) return `${name} (extend +${log.itemAmount})`;
		if (log.itemAmount < 0) return `${name} (shorten ${log.itemAmount})`;
	}
	if (log.itemType === "AddEventReward" && typeof log.itemAmount === "number") {
		if (log.itemAmount > 0) return `${name} (reward +${log.itemAmount})`;
		if (log.itemAmount < 0) return `${name} (reward ${log.itemAmount})`;
	}
	return name;
}
export { normalizeWorldItemType as a, normalizeFactionIds as c, mergeWorldEventLogs as i, normalizeWorldMapResource as l, computeWorldEventTiming as n, findMatchingResourceGroup as o, describeWorldEventItemLog as r, formatWorldMapResourceName as s, computeOriginalTimingBounds as t };

//# sourceMappingURL=world-event-timing.js.map