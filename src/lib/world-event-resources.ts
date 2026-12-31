export const WORLD_MAP_RESOURCES = ['WATER', 'FARMS', 'MINE', 'OIL', 'LUMBER', 'MEDICINE'] as const;

export type WorldMapResource = (typeof WORLD_MAP_RESOURCES)[number];

export const worldMapResourceNames: Record<WorldMapResource, string> = {
	WATER: 'Water',
	FARMS: 'Farms',
	MINE: 'Mine',
	OIL: 'Oil',
	LUMBER: 'Lumber',
	MEDICINE: 'Medicine',
};

export interface WorldEventResourceGoal {
	Resource: WorldMapResource;
	Current: number;
	Goal: number;
}

export interface WorldEventResourceProgressGroup {
	FactionIds: number[];
	Resources: WorldEventResourceGoal[];
}

export type WorldMapResourceCounts = Record<WorldMapResource, number>;

export interface FactionTerritoryResources {
	factionId: number;
	allianceId: number;
	territoryCount: number;
	resources: WorldMapResourceCounts;
	totalResources: number;
}

export interface TerritoryResourcesSnapshot {
	updatedAt: string | null;
	byFaction: Record<number, FactionTerritoryResources>;
	totalTerritories: number;
	totalByResource: WorldMapResourceCounts;
	totalResources: number;
}

export interface ResourceProgressBreakdown {
	total: number;
	goal: number;
	fromTerritories: number;
	fromMissions: number;
	totalPercent: number;
	territoryPercent: number;
	missionPercent: number;
}

export function createEmptyResourceCounts(): WorldMapResourceCounts {
	return {
		WATER: 0,
		FARMS: 0,
		MINE: 0,
		OIL: 0,
		LUMBER: 0,
		MEDICINE: 0,
	};
}

export function computeTerritoryResources(
	territoryStates: Array<{
		territoryId: number;
		factionId: number;
		allianceId: number;
		createdAt?: Date | string | null;
	}>,
	worldLocations: unknown[],
): TerritoryResourcesSnapshot {
	const resourcesByLocationId = new Map<
		number,
		Array<{ resource: WorldMapResource; count: number }>
	>();

	for (const loc of worldLocations) {
		if (!loc || typeof loc !== 'object' || Array.isArray(loc)) continue;
		const record = loc as Record<string, unknown>;
		const id = typeof record.Id === 'number' ? record.Id : Number(record.Id);
		if (!Number.isInteger(id)) continue;

		const rawResources = record.Resources;
		if (!Array.isArray(rawResources)) continue;

		const parsed: Array<{ resource: WorldMapResource; count: number }> = [];
		for (const entry of rawResources) {
			if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
			const resRecord = entry as Record<string, unknown>;
			const resource = normalizeWorldMapResource(resRecord.Resource);
			const count = typeof resRecord.Count === 'number' ? resRecord.Count : Number(resRecord.Count);
			if (!resource || !Number.isFinite(count) || count <= 0) continue;
			parsed.push({ resource, count });
		}
		if (parsed.length > 0) {
			resourcesByLocationId.set(id, parsed);
		}
	}

	const byFaction: Record<number, FactionTerritoryResources> = {};
	const totalByResource = createEmptyResourceCounts();
	let totalTerritories = 0;
	let totalResources = 0;
	let latestTimestamp: number | null = null;

	for (const state of territoryStates) {
		if (state.createdAt) {
			const ts = new Date(state.createdAt).getTime();
			if (Number.isFinite(ts) && (latestTimestamp === null || ts > latestTimestamp)) {
				latestTimestamp = ts;
			}
		}

		if (!Number.isInteger(state.factionId) || state.factionId <= 0) continue;

		let entry = byFaction[state.factionId];
		if (!entry) {
			entry = {
				factionId: state.factionId,
				allianceId: Number.isInteger(state.allianceId) ? state.allianceId : 0,
				territoryCount: 0,
				resources: createEmptyResourceCounts(),
				totalResources: 0,
			};
			byFaction[state.factionId] = entry;
		} else if (
			entry.allianceId === 0 &&
			Number.isInteger(state.allianceId) &&
			state.allianceId > 0
		) {
			entry.allianceId = state.allianceId;
		}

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
		totalResources,
	};
}

export function sumTerritoryResourcesForFactions(
	byFaction: Record<number, FactionTerritoryResources>,
	factionIds: unknown,
): {
	territoryCount: number;
	resources: WorldMapResourceCounts;
	totalResources: number;
} {
	const resources = createEmptyResourceCounts();
	let territoryCount = 0;
	let totalResources = 0;

	for (const factionId of normalizeFactionIds(factionIds)) {
		const entry = byFaction[factionId];
		if (!entry) continue;
		territoryCount += entry.territoryCount;
		totalResources += entry.totalResources;
		for (const resource of WORLD_MAP_RESOURCES) {
			resources[resource] += entry.resources[resource];
		}
	}

	return { territoryCount, resources, totalResources };
}

export function computeResourceBreakdown(
	totalCurrent: number,
	goal: number,
	fromTerritories: number,
): ResourceProgressBreakdown {
	const safeTotal = Number.isFinite(totalCurrent) ? Math.max(0, totalCurrent) : 0;
	const safeGoal = Number.isFinite(goal) ? Math.max(0, goal) : 0;
	const safeTerritories = Number.isFinite(fromTerritories) ? Math.max(0, fromTerritories) : 0;
	const fromMissions = Math.max(0, safeTotal - safeTerritories);
	const totalPercent = safeGoal > 0 ? Math.min(100, (safeTotal * 100) / safeGoal) : 0;
	const territoryPercent =
		safeGoal > 0 ? Math.min(totalPercent, (safeTerritories * 100) / safeGoal) : 0;
	const missionPercent = Math.max(0, totalPercent - territoryPercent);

	return {
		total: safeTotal,
		goal: safeGoal,
		fromTerritories: safeTerritories,
		fromMissions,
		totalPercent,
		territoryPercent,
		missionPercent,
	};
}

export interface WorldLocationResource {
	resource: WorldMapResource;
	count: number;
}

export interface WorldLocationSummary {
	id: number;
	name: string;
	resources: WorldLocationResource[];
}

export function normalizeWorldLocations(rawLocations: unknown[]): WorldLocationSummary[] {
	const results: WorldLocationSummary[] = [];

	for (const raw of rawLocations) {
		if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
		const record = raw as Record<string, unknown>;
		const id = typeof record.Id === 'number' ? record.Id : Number(record.Id);
		if (!Number.isInteger(id)) continue;

		const name = typeof record.Name === 'string' ? record.Name : '';
		const resources: WorldLocationResource[] = [];

		if (Array.isArray(record.Resources)) {
			for (const entry of record.Resources) {
				if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
				const resRecord = entry as Record<string, unknown>;
				const resource = normalizeWorldMapResource(resRecord.Resource);
				const count =
					typeof resRecord.Count === 'number' ? resRecord.Count : Number(resRecord.Count);
				if (!resource || !Number.isFinite(count) || count <= 0) continue;
				resources.push({ resource, count });
			}
		}

		results.push({ id, name, resources });
	}

	return results.sort((a, b) => a.id - b.id);
}

export function normalizeWorldMapResource(raw: unknown): WorldMapResource | null {
	if (typeof raw === 'number' && Number.isInteger(raw)) {
		return WORLD_MAP_RESOURCES[raw] ?? null;
	}
	if (typeof raw === 'string') {
		const normalized = raw.trim().toUpperCase();
		if ((WORLD_MAP_RESOURCES as readonly string[]).includes(normalized)) {
			return normalized as WorldMapResource;
		}
	}
	return null;
}

export function formatWorldMapResourceName(resource: string): string {
	const normalized = normalizeWorldMapResource(resource);
	if (normalized) {
		return worldMapResourceNames[normalized];
	}
	if (!resource) return '';
	return resource.charAt(0).toUpperCase() + resource.slice(1).toLowerCase();
}

export function normalizeFactionIds(ids: unknown): number[] {
	if (!Array.isArray(ids)) return [];
	const unique = new Set<number>();
	for (const entry of ids) {
		if (typeof entry === 'number' && Number.isInteger(entry)) {
			unique.add(entry);
		}
	}
	return Array.from(unique).sort((a, b) => a - b);
}

export function findMatchingResourceGroup(
	groups: WorldEventResourceProgressGroup[] | undefined | null,
	factionIds: unknown,
): WorldEventResourceProgressGroup | null {
	if (!groups || groups.length === 0) return null;
	const target = normalizeFactionIds(factionIds);
	if (target.length === 0) return null;
	const targetKey = target.join(',');
	return (
		groups.find((group) => normalizeFactionIds(group.FactionIds).join(',') === targetKey) ?? null
	);
}
