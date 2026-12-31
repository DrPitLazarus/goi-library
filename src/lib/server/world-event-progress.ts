import isEqual from 'lodash/isEqual';
import {
	normalizeFactionIds,
	normalizeWorldMapResource,
	type WorldEventResourceGoal,
	type WorldEventResourceProgressGroup,
	type WorldMapResource,
} from '#lib/world-event-resources.ts';

export interface WorldEventProgressHistoryEntry {
	date: string;
	submitterId: number;
	progress: any[];
	resourceProgress?: WorldEventResourceProgressGroup[];
}

export interface BuildWorldEventProgressHistoryParams {
	incomingProgress: any[];
	incomingResourceProgress?: WorldEventResourceProgressGroup[] | null;
	incomingCompleteTime: Date | null;
	previousEvent?: {
		progress: any[];
		resourceProgress?: WorldEventResourceProgressGroup[];
		progressHistory: WorldEventProgressHistoryEntry[];
		completeTime: Date | null;
		updatedAt?: Date | null;
	};
	submitterId: number;
}

export function buildWorldEventProgressHistory({
	incomingProgress,
	incomingResourceProgress,
	incomingCompleteTime,
	previousEvent,
	submitterId,
}: BuildWorldEventProgressHistoryParams): WorldEventProgressHistoryEntry[] {
	if (!previousEvent) {
		return [];
	}

	const progressHistory: WorldEventProgressHistoryEntry[] = [];
	const isCompleted = incomingCompleteTime !== null || previousEvent.completeTime !== null;
	const previousResourceProgress = previousEvent.resourceProgress ?? [];

	const progressChanged = Boolean(
		incomingProgress && !isEqual(incomingProgress, previousEvent.progress),
	);
	const resourceProgressChanged =
		incomingResourceProgress !== undefined &&
		incomingResourceProgress !== null &&
		!isEqual(incomingResourceProgress, previousResourceProgress);

	if (!isCompleted && (progressChanged || resourceProgressChanged)) {
		const entry: WorldEventProgressHistoryEntry = {
			date: previousEvent.updatedAt?.toISOString() ?? new Date().toISOString(),
			submitterId,
			progress: previousEvent.progress ?? [],
		};
		if (previousResourceProgress.length > 0) {
			entry.resourceProgress = previousResourceProgress;
		}
		progressHistory.push(entry);
	}

	progressHistory.push(
		...previousEvent.progressHistory.toSorted(
			(a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
		),
	);

	return progressHistory;
}

export interface ParsedResourceObjective {
	appliedFactionIds: number[] | null;
	combined: boolean;
	requiredResources: Array<{ resource: WorldMapResource; goal: number }>;
}

function isRecord(val: unknown): val is Record<string, unknown> {
	return val !== null && typeof val === 'object' && !Array.isArray(val);
}

function parseFactionIdList(rawList: unknown, rawString: unknown): number[] | null {
	const ids = new Set<number>();

	if (Array.isArray(rawList)) {
		for (const item of rawList) {
			if (typeof item === 'number' && Number.isInteger(item)) {
				ids.add(item);
			} else if (isRecord(item) && typeof item.Id === 'number' && Number.isInteger(item.Id)) {
				ids.add(item.Id);
			}
		}
	}

	if (ids.size === 0 && typeof rawString === 'string' && rawString.trim().length > 0) {
		for (const token of rawString.split(',')) {
			const trimmed = token.trim();
			if (/^\d+$/.test(trimmed)) {
				ids.add(Number(trimmed));
			}
		}
	}

	return ids.size > 0 ? Array.from(ids).sort((a, b) => a - b) : null;
}

function parseRequiredResources(
	rawRequired: unknown,
	rawResourcesString: unknown,
): Array<{ resource: WorldMapResource; goal: number }> {
	const merged = new Map<WorldMapResource, number>();

	const addResource = (rawRes: unknown, rawCount: unknown) => {
		const resource = normalizeWorldMapResource(rawRes);
		const goal = typeof rawCount === 'number' ? rawCount : Number(rawCount);
		if (!resource || !Number.isFinite(goal) || goal < 0) return;
		const existing = merged.get(resource);
		merged.set(resource, existing !== undefined ? Math.max(existing, goal) : goal);
	};

	if (Array.isArray(rawRequired)) {
		for (const entry of rawRequired) {
			if (!isRecord(entry)) continue;
			addResource(entry.Resource, entry.Count);
		}
	}

	if (
		merged.size === 0 &&
		typeof rawResourcesString === 'string' &&
		rawResourcesString.trim().length > 0
	) {
		for (const part of rawResourcesString.split(',')) {
			const [resPart, countPart] = part.split(':');
			if (resPart && countPart !== undefined) {
				addResource(resPart, countPart);
			}
		}
	}

	return Array.from(merged.entries()).map(([resource, goal]) => ({ resource, goal }));
}

export function extractResourceObjectives(rawObjectives: unknown): ParsedResourceObjective[] {
	const list = Array.isArray(rawObjectives)
		? rawObjectives
		: isRecord(rawObjectives)
			? [rawObjectives]
			: [];

	const parsed: ParsedResourceObjective[] = [];
	for (const obj of list) {
		if (!isRecord(obj)) continue;
		const rawType =
			typeof obj.Type === 'string' ? obj.Type : typeof obj._type === 'string' ? obj._type : '';
		const isPossessResource =
			rawType === 'WorldEventPossessResourceObjective' ||
			rawType.endsWith('.WorldEventPossessResourceObjective');
		const hasResourceFields =
			Array.isArray(obj.RequiredResources) || typeof obj.ResourcesString === 'string';

		if (!isPossessResource && !hasResourceFields) continue;

		const requiredResources = parseRequiredResources(obj.RequiredResources, obj.ResourcesString);
		if (requiredResources.length === 0) continue;

		parsed.push({
			appliedFactionIds: parseFactionIdList(obj.AppliedFactions, obj.AppliedFactionsString),
			combined: Boolean(obj.Combined),
			requiredResources,
		});
	}

	return parsed;
}

export function parseFactionResources(
	factions: unknown,
): Map<number, Map<WorldMapResource, number>> {
	const byFaction = new Map<number, Map<WorldMapResource, number>>();
	if (!Array.isArray(factions)) return byFaction;

	for (const faction of factions) {
		if (!isRecord(faction) || typeof faction.FactionId !== 'number') continue;
		if (!Array.isArray(faction.Resources)) continue;

		const resMap = new Map<WorldMapResource, number>();
		for (const entry of faction.Resources) {
			if (!isRecord(entry)) continue;
			const resource = normalizeWorldMapResource(entry.Resource);
			if (!resource) continue;
			if (typeof entry.Current === 'number' && Number.isFinite(entry.Current)) {
				resMap.set(resource, entry.Current);
			}
		}

		if (resMap.size > 0 || faction.Resources.length === 0) {
			byFaction.set(faction.FactionId, resMap);
		}
	}

	return byFaction;
}

export function parseAlliances(alliances: unknown): Map<number, number[]> {
	const byAlliance = new Map<number, number[]>();
	if (!Array.isArray(alliances)) return byAlliance;

	for (const alliance of alliances) {
		if (!isRecord(alliance) || typeof alliance.Id !== 'number') continue;
		const ids = parseFactionIdList(alliance.FactionIds ?? alliance.MemberFactions, undefined);
		if (ids && ids.length > 0) {
			byAlliance.set(alliance.Id, ids);
		}
	}

	return byAlliance;
}

export interface ComputeWorldEventResourceProgressParams {
	rawObjectives: unknown;
	eventProgress: unknown;
	allianceId: number;
	factionResources: Map<number, Map<WorldMapResource, number>>;
	alliances: Map<number, number[]>;
}

/**
 * Computes per-resource progress groups for a world event using current faction resource counts.
 * Returns `null` when the payload has no faction resource data (so callers preserve prior state),
 * or `[]` when the event has no possess-resource objectives.
 */
export function computeWorldEventResourceProgress({
	rawObjectives,
	eventProgress,
	allianceId,
	factionResources,
	alliances,
}: ComputeWorldEventResourceProgressParams): WorldEventResourceProgressGroup[] | null {
	const objectives = extractResourceObjectives(rawObjectives);
	if (objectives.length === 0) {
		return [];
	}

	if (factionResources.size === 0) {
		return null;
	}

	const groups: number[][] = [];
	const seenGroupKeys = new Set<string>();
	const addGroup = (rawIds: number[]) => {
		const normalized = normalizeFactionIds(rawIds);
		if (normalized.length === 0) return;
		const key = normalized.join(',');
		if (seenGroupKeys.has(key)) return;
		seenGroupKeys.add(key);
		groups.push(normalized);
	};

	if (Array.isArray(eventProgress)) {
		for (const entry of eventProgress) {
			if (!isRecord(entry)) continue;
			addGroup(normalizeFactionIds(entry.FactionIds));
		}
	}

	if (groups.length === 0 && allianceId > 0) {
		const allianceFactions = alliances.get(allianceId);
		if (allianceFactions && allianceFactions.length > 0) {
			addGroup(allianceFactions);
		}
	}

	if (groups.length === 0) {
		for (const obj of objectives) {
			if (!obj.appliedFactionIds || obj.appliedFactionIds.length === 0) continue;
			if (obj.combined) {
				addGroup(obj.appliedFactionIds);
			} else {
				for (const fid of obj.appliedFactionIds) {
					addGroup([fid]);
				}
			}
		}
	}

	if (groups.length === 0) {
		return null;
	}

	const results: WorldEventResourceProgressGroup[] = [];
	let missingFactionData = false;

	for (const factionIds of groups) {
		const hasAllFactions = factionIds.every((fid) => factionResources.has(fid));
		if (!hasAllFactions) {
			missingFactionData = true;
			continue;
		}

		let matching = objectives.filter(
			(obj) =>
				obj.appliedFactionIds !== null &&
				factionIds.every((fid) => obj.appliedFactionIds!.includes(fid)),
		);

		if (matching.length === 0) {
			matching = objectives.filter((obj) => obj.appliedFactionIds === null || allianceId > 0);
		}

		const requiredByResource = new Map<WorldMapResource, number>();
		for (const obj of matching) {
			for (const req of obj.requiredResources) {
				const existing = requiredByResource.get(req.resource);
				requiredByResource.set(
					req.resource,
					existing !== undefined ? Math.max(existing, req.goal) : req.goal,
				);
			}
		}

		if (requiredByResource.size === 0) continue;

		const resources: WorldEventResourceGoal[] = [];
		for (const [resource, goal] of requiredByResource) {
			let current = 0;
			for (const fid of factionIds) {
				current += factionResources.get(fid)?.get(resource) ?? 0;
			}
			resources.push({
				Resource: resource,
				Current: current,
				Goal: goal,
			});
		}

		results.push({
			FactionIds: factionIds,
			Resources: resources,
		});
	}

	if (results.length === 0 && missingFactionData) {
		return null;
	}

	return results;
}
