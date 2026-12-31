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
