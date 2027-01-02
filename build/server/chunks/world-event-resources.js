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
function createEmptyResourceCounts() {
	return {
		WATER: 0,
		FARMS: 0,
		MINE: 0,
		OIL: 0,
		LUMBER: 0,
		MEDICINE: 0
	};
}
function computeTerritoryResources(territoryStates, worldLocations) {
	const resourcesByLocationId = /* @__PURE__ */ new Map();
	for (const loc of worldLocations) {
		if (!loc || typeof loc !== "object" || Array.isArray(loc)) continue;
		const record = loc;
		const id = typeof record.Id === "number" ? record.Id : Number(record.Id);
		if (!Number.isInteger(id)) continue;
		const rawResources = record.Resources;
		if (!Array.isArray(rawResources)) continue;
		const parsed = [];
		for (const entry of rawResources) {
			if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
			const resRecord = entry;
			const resource = normalizeWorldMapResource(resRecord.Resource);
			const count = typeof resRecord.Count === "number" ? resRecord.Count : Number(resRecord.Count);
			if (!resource || !Number.isFinite(count) || count <= 0) continue;
			parsed.push({
				resource,
				count
			});
		}
		if (parsed.length > 0) resourcesByLocationId.set(id, parsed);
	}
	const byFaction = {};
	const totalByResource = createEmptyResourceCounts();
	let totalTerritories = 0;
	let totalResources = 0;
	let latestTimestamp = null;
	for (const state of territoryStates) {
		if (state.createdAt) {
			const ts = new Date(state.createdAt).getTime();
			if (Number.isFinite(ts) && (latestTimestamp === null || ts > latestTimestamp)) latestTimestamp = ts;
		}
		if (!Number.isInteger(state.factionId) || state.factionId <= 0) continue;
		let entry = byFaction[state.factionId];
		if (!entry) {
			entry = {
				factionId: state.factionId,
				allianceId: Number.isInteger(state.allianceId) ? state.allianceId : 0,
				territoryCount: 0,
				resources: createEmptyResourceCounts(),
				totalResources: 0
			};
			byFaction[state.factionId] = entry;
		} else if (entry.allianceId === 0 && Number.isInteger(state.allianceId) && state.allianceId > 0) entry.allianceId = state.allianceId;
		entry.territoryCount += 1;
		totalTerritories += 1;
		const locResources = resourcesByLocationId.get(state.territoryId);
		if (!locResources) continue;
		for (const { resource, count } of locResources) {
			entry.resources[resource] += count;
			entry.totalResources += count;
			totalByResource[resource] += count;
			totalResources += count;
		}
	}
	return {
		updatedAt: latestTimestamp !== null ? new Date(latestTimestamp).toISOString() : null,
		byFaction,
		totalTerritories,
		totalByResource,
		totalResources
	};
}
function sumTerritoryResourcesForFactions(byFaction, factionIds) {
	const resources = createEmptyResourceCounts();
	let territoryCount = 0;
	let totalResources = 0;
	for (const factionId of normalizeFactionIds(factionIds)) {
		const entry = byFaction[factionId];
		if (!entry) continue;
		territoryCount += entry.territoryCount;
		totalResources += entry.totalResources;
		for (const resource of WORLD_MAP_RESOURCES) resources[resource] += entry.resources[resource];
	}
	return {
		territoryCount,
		resources,
		totalResources
	};
}
function computeResourceBreakdown(totalCurrent, goal, fromTerritories) {
	const safeTotal = Number.isFinite(totalCurrent) ? Math.max(0, totalCurrent) : 0;
	const safeGoal = Number.isFinite(goal) ? Math.max(0, goal) : 0;
	const safeTerritories = Number.isFinite(fromTerritories) ? Math.max(0, fromTerritories) : 0;
	const fromMissions = Math.max(0, safeTotal - safeTerritories);
	const totalPercent = safeGoal > 0 ? Math.min(100, safeTotal * 100 / safeGoal) : 0;
	const territoryPercent = safeGoal > 0 ? Math.min(totalPercent, safeTerritories * 100 / safeGoal) : 0;
	return {
		total: safeTotal,
		goal: safeGoal,
		fromTerritories: safeTerritories,
		fromMissions,
		totalPercent,
		territoryPercent,
		missionPercent: Math.max(0, totalPercent - territoryPercent)
	};
}
function normalizeWorldLocations(rawLocations) {
	const results = [];
	for (const raw of rawLocations) {
		if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
		const record = raw;
		const id = typeof record.Id === "number" ? record.Id : Number(record.Id);
		if (!Number.isInteger(id)) continue;
		const name = typeof record.Name === "string" ? record.Name : "";
		const resources = [];
		if (Array.isArray(record.Resources)) for (const entry of record.Resources) {
			if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
			const resRecord = entry;
			const resource = normalizeWorldMapResource(resRecord.Resource);
			const count = typeof resRecord.Count === "number" ? resRecord.Count : Number(resRecord.Count);
			if (!resource || !Number.isFinite(count) || count <= 0) continue;
			resources.push({
				resource,
				count
			});
		}
		results.push({
			id,
			name,
			resources
		});
	}
	return results.sort((a, b) => a.id - b.id);
}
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
export { formatWorldMapResourceName as a, normalizeWorldMapResource as c, findMatchingResourceGroup as i, sumTerritoryResourcesForFactions as l, computeResourceBreakdown as n, normalizeFactionIds as o, computeTerritoryResources as r, normalizeWorldLocations as s, WORLD_MAP_RESOURCES as t };

//# sourceMappingURL=world-event-resources.js.map