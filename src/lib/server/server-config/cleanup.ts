import { sha256Hex, type ChangeCounts } from './normalize.ts';

export interface CleanupVersionRow {
	id: number;
	contentHash: string;
	rawHashes: string[];
	dataSetId: string | null;
	label: string | null;
	firstSeenAt: Date;
	lastSeenAt: Date;
	entityCounts: Record<string, number>;
	changeSummary: Record<string, ChangeCounts>;
}

export interface CleanupEntityRow {
	id: number;
	entityType: string;
	entityKey: string;
	dataHash: string;
	canonicalDataHash: string;
	validFromVersion: number;
	validToVersion: number | null;
}

export interface CleanupChangeRow {
	id: number;
	versionId: number;
	entityType: string;
	entityKey: string;
	changeType: 'added' | 'modified' | 'removed';
	oldEntityId: number | null;
	newEntityId: number | null;
}

export interface StrippedPhantomChange {
	changeId: number;
	versionId: number;
	entityType: string;
	entityKey: string;
	oldEntityId: number;
	newEntityId: number;
}

export interface CollapsedVersionInfo {
	versionId: number;
	targetVersionId: number;
	label: string | null;
	firstSeenAt: Date;
	lastSeenAt: Date;
	mergedRawHashesCount: number;
	strippedChangeCount: number;
}

export interface EntityUpdatePlan {
	id: number;
	dataHash: string;
	validToVersion: number | null;
	dataHashChanged: boolean;
	validToChanged: boolean;
}

export interface VersionUpdatePlan {
	id: number;
	contentHash: string;
	rawHashes: string[];
	label: string | null;
	firstSeenAt: Date;
	lastSeenAt: Date;
	entityCounts: Record<string, number>;
	changeSummary: Record<string, ChangeCounts>;
	changed: boolean;
}

export interface CleanupPlan {
	entityUpdates: EntityUpdatePlan[];
	repointChangeOldEntities: Array<{ changeId: number; oldEntityId: number }>;
	deleteChangeIds: number[];
	deleteEntityIds: number[];
	versionUpdates: VersionUpdatePlan[];
	deleteVersionIds: number[];
	versionRemap: Map<number, number>;
	collapsedVersions: CollapsedVersionInfo[];
	strippedChanges: StrippedPhantomChange[];
	warnings: string[];
}

function stableJsonEqual(a: unknown, b: unknown): boolean {
	return JSON.stringify(a) === JSON.stringify(b);
}

function sortRecordKeys<T>(record: Record<string, T>): Record<string, T> {
	const sorted: Record<string, T> = {};
	for (const key of Object.keys(record).sort()) {
		sorted[key] = record[key];
	}
	return sorted;
}

function mergeRawHashes(base: string[], incoming: string[]): string[] {
	const seen = new Set(base);
	const merged = [...base];
	for (const hash of incoming) {
		if (!seen.has(hash)) {
			seen.add(hash);
			merged.push(hash);
		}
	}
	return merged;
}

export function planServerConfigCleanup(input: {
	versions: CleanupVersionRow[];
	entities: CleanupEntityRow[];
	changes: CleanupChangeRow[];
}): CleanupPlan {
	const sortedVersions = [...input.versions].sort((a, b) => a.id - b.id);
	const entityById = new Map<number, CleanupEntityRow>();
	for (const entity of input.entities) {
		entityById.set(entity.id, entity);
	}

	const changesByVersion = new Map<number, CleanupChangeRow[]>();
	for (const change of input.changes) {
		let list = changesByVersion.get(change.versionId);
		if (!list) {
			list = [];
			changesByVersion.set(change.versionId, list);
		}
		list.push(change);
	}

	const entityRedirect = new Map<number, number>();
	const resolveEntityId = (id: number): number => {
		let current = id;
		const visited = new Set<number>();
		while (entityRedirect.has(current)) {
			if (visited.has(current)) {
				throw new Error(`Detected cycle in entity redirect chain at entity #${current}.`);
			}
			visited.add(current);
			current = entityRedirect.get(current)!;
		}
		return current;
	};

	const versionRedirect = new Map<number, number>();
	const resolveVersionId = (id: number): number => {
		let current = id;
		const visited = new Set<number>();
		while (versionRedirect.has(current)) {
			if (visited.has(current)) {
				throw new Error(`Detected cycle in version redirect chain at version #${current}.`);
			}
			visited.add(current);
			current = versionRedirect.get(current)!;
		}
		return current;
	};

	const effectiveValidTo = new Map<number, number | null>();
	const deleteChangeIds: number[] = [];
	const deleteEntityIds = new Set<number>();
	const repointChangeOldEntities: Array<{ changeId: number; oldEntityId: number }> = [];
	const strippedChanges: StrippedPhantomChange[] = [];
	const collapsedVersions: CollapsedVersionInfo[] = [];
	const warnings: string[] = [];

	interface WorkingVersion {
		original: CleanupVersionRow;
		rawHashes: string[];
		label: string | null;
		firstSeenAt: Date;
		lastSeenAt: Date;
		changeSummary: Record<string, ChangeCounts>;
	}

	const survivingVersions: WorkingVersion[] = [];
	const survivingVersionIds = new Set<number>();
	const deleteVersionIds: number[] = [];

	const ensureSummary = (
		summary: Record<string, ChangeCounts>,
		entityType: string,
	): ChangeCounts => {
		let counts = summary[entityType];
		if (!counts) {
			counts = { added: 0, modified: 0, removed: 0 };
			summary[entityType] = counts;
		}
		return counts;
	};

	for (let i = 0; i < sortedVersions.length; i++) {
		const version = sortedVersions[i];
		const versionChanges = changesByVersion.get(version.id) ?? [];
		const versionSummary: Record<string, ChangeCounts> = {};
		const versionStripped: StrippedPhantomChange[] = [];
		let keptChangeCount = 0;

		for (const change of versionChanges) {
			const resolvedOldId =
				change.oldEntityId !== null ? resolveEntityId(change.oldEntityId) : null;

			if (
				change.changeType === 'modified' &&
				resolvedOldId !== null &&
				change.newEntityId !== null
			) {
				const oldEntity = entityById.get(resolvedOldId);
				const newEntity = entityById.get(change.newEntityId);
				if (!oldEntity || !newEntity) {
					throw new Error(
						`Change #${change.id} (v${version.id}) references missing entity (${resolvedOldId} -> ${change.newEntityId}).`,
					);
				}

				if (oldEntity.canonicalDataHash === newEntity.canonicalDataHash) {
					deleteChangeIds.push(change.id);
					deleteEntityIds.add(newEntity.id);
					entityRedirect.set(newEntity.id, oldEntity.id);
					const newValidTo = effectiveValidTo.has(newEntity.id)
						? effectiveValidTo.get(newEntity.id)!
						: newEntity.validToVersion;
					effectiveValidTo.set(oldEntity.id, newValidTo);

					const stripped: StrippedPhantomChange = {
						changeId: change.id,
						versionId: version.id,
						entityType: change.entityType,
						entityKey: change.entityKey,
						oldEntityId: oldEntity.id,
						newEntityId: newEntity.id,
					};
					strippedChanges.push(stripped);
					versionStripped.push(stripped);
					continue;
				}
			}

			keptChangeCount++;
			if (resolvedOldId !== null && resolvedOldId !== change.oldEntityId) {
				repointChangeOldEntities.push({ changeId: change.id, oldEntityId: resolvedOldId });
			}
			ensureSummary(versionSummary, change.entityType)[change.changeType]++;
		}

		const canCollapse = i > 0 && keptChangeCount === 0;
		if (canCollapse) {
			const target = survivingVersions[survivingVersions.length - 1];
			versionRedirect.set(version.id, target.original.id);
			deleteVersionIds.push(version.id);

			const prevRawCount = target.rawHashes.length;
			target.rawHashes = mergeRawHashes(target.rawHashes, version.rawHashes);
			const addedRawCount = target.rawHashes.length - prevRawCount;

			if (version.firstSeenAt.getTime() < target.firstSeenAt.getTime()) {
				target.firstSeenAt = version.firstSeenAt;
			}
			if (version.lastSeenAt.getTime() > target.lastSeenAt.getTime()) {
				target.lastSeenAt = version.lastSeenAt;
			}
			if (!target.label && version.label) {
				target.label = version.label;
			} else if (target.label && version.label && target.label !== version.label) {
				warnings.push(
					`Collapsed v${version.id} (label "${version.label}") into v${target.original.id} (label "${target.label}"); kept target label.`,
				);
			}

			collapsedVersions.push({
				versionId: version.id,
				targetVersionId: target.original.id,
				label: version.label,
				firstSeenAt: version.firstSeenAt,
				lastSeenAt: version.lastSeenAt,
				mergedRawHashesCount: addedRawCount,
				strippedChangeCount: versionStripped.length,
			});
		} else {
			survivingVersions.push({
				original: version,
				rawHashes: [...version.rawHashes],
				label: version.label,
				firstSeenAt: version.firstSeenAt,
				lastSeenAt: version.lastSeenAt,
				changeSummary: sortRecordKeys(versionSummary),
			});
			survivingVersionIds.add(version.id);
		}
	}

	const survivingEntities: Array<{
		entity: CleanupEntityRow;
		finalValidTo: number | null;
	}> = [];
	const entityUpdates: EntityUpdatePlan[] = [];

	for (const entity of input.entities) {
		if (deleteEntityIds.has(entity.id)) continue;

		if (!survivingVersionIds.has(entity.validFromVersion)) {
			throw new Error(
				`Invariant violation: surviving entity #${entity.id} (${entity.entityType}:${entity.entityKey}) has validFromVersion=${entity.validFromVersion}, which is marked for deletion.`,
			);
		}

		const rawValidTo = effectiveValidTo.has(entity.id)
			? effectiveValidTo.get(entity.id)!
			: entity.validToVersion;
		const finalValidTo = rawValidTo !== null ? resolveVersionId(rawValidTo) : null;

		if (finalValidTo !== null) {
			if (!survivingVersionIds.has(finalValidTo)) {
				throw new Error(
					`Invariant violation: surviving entity #${entity.id} resolved validToVersion=${finalValidTo}, which is not a surviving version.`,
				);
			}
			if (finalValidTo < entity.validFromVersion) {
				throw new Error(
					`Invariant violation: surviving entity #${entity.id} has validToVersion=${finalValidTo} < validFromVersion=${entity.validFromVersion}.`,
				);
			}
		}

		survivingEntities.push({ entity, finalValidTo });

		const dataHashChanged = entity.dataHash !== entity.canonicalDataHash;
		const validToChanged = entity.validToVersion !== finalValidTo;
		if (dataHashChanged || validToChanged) {
			entityUpdates.push({
				id: entity.id,
				dataHash: entity.canonicalDataHash,
				validToVersion: finalValidTo,
				dataHashChanged,
				validToChanged,
			});
		}
	}

	const deletedChangeIdSet = new Set(deleteChangeIds);
	const repointByChangeId = new Map(
		repointChangeOldEntities.map((r) => [r.changeId, r.oldEntityId]),
	);
	for (const change of input.changes) {
		if (deletedChangeIdSet.has(change.id)) continue;
		if (!survivingVersionIds.has(change.versionId)) {
			throw new Error(
				`Invariant violation: surviving change #${change.id} references deleted version v${change.versionId}.`,
			);
		}
		const finalOldId = repointByChangeId.has(change.id)
			? repointByChangeId.get(change.id)!
			: change.oldEntityId;
		if (finalOldId !== null && deleteEntityIds.has(finalOldId)) {
			throw new Error(
				`Invariant violation: surviving change #${change.id} still references deleted oldEntityId #${finalOldId}.`,
			);
		}
		if (change.newEntityId !== null && deleteEntityIds.has(change.newEntityId)) {
			throw new Error(
				`Invariant violation: surviving change #${change.id} references deleted newEntityId #${change.newEntityId}.`,
			);
		}
	}

	const versionUpdates: VersionUpdatePlan[] = [];
	let previousContentHash: string | null = null;

	for (const working of survivingVersions) {
		const versionId = working.original.id;
		const seenActiveKeys = new Set<string>();
		const hashLines: string[] = [];
		const counts: Record<string, number> = {};

		for (const { entity, finalValidTo } of survivingEntities) {
			if (
				entity.validFromVersion <= versionId &&
				(finalValidTo === null || finalValidTo >= versionId)
			) {
				const composite = `${entity.entityType}\0${entity.entityKey}`;
				if (seenActiveKeys.has(composite)) {
					throw new Error(
						`Invariant violation: duplicate active entity ${entity.entityType}:${entity.entityKey} at surviving version v${versionId}.`,
					);
				}
				seenActiveKeys.add(composite);
				hashLines.push(`${composite}\0${entity.canonicalDataHash}`);
				counts[entity.entityType] = (counts[entity.entityType] ?? 0) + 1;
			}
		}

		hashLines.sort();
		const contentHash = sha256Hex(hashLines.join('\n'));
		const entityCounts = sortRecordKeys(counts);

		if (previousContentHash !== null && contentHash === previousContentHash) {
			warnings.push(
				`Surviving version v${versionId} has the same recomputed contentHash as the preceding surviving version.`,
			);
		}
		previousContentHash = contentHash;

		const changed =
			working.original.contentHash !== contentHash ||
			!stableJsonEqual(working.original.rawHashes, working.rawHashes) ||
			working.original.label !== working.label ||
			working.original.firstSeenAt.getTime() !== working.firstSeenAt.getTime() ||
			working.original.lastSeenAt.getTime() !== working.lastSeenAt.getTime() ||
			!stableJsonEqual(sortRecordKeys(working.original.entityCounts), entityCounts) ||
			!stableJsonEqual(sortRecordKeys(working.original.changeSummary), working.changeSummary);

		if (changed) {
			versionUpdates.push({
				id: versionId,
				contentHash,
				rawHashes: working.rawHashes,
				label: working.label,
				firstSeenAt: working.firstSeenAt,
				lastSeenAt: working.lastSeenAt,
				entityCounts,
				changeSummary: working.changeSummary,
				changed,
			});
		}
	}

	const versionRemap = new Map<number, number>();
	for (const collapsedId of deleteVersionIds) {
		versionRemap.set(collapsedId, resolveVersionId(collapsedId));
	}

	return {
		entityUpdates,
		repointChangeOldEntities,
		deleteChangeIds,
		deleteEntityIds: Array.from(deleteEntityIds).sort((a, b) => a - b),
		versionUpdates,
		deleteVersionIds,
		versionRemap,
		collapsedVersions,
		strippedChanges,
		warnings,
	};
}
