import { and, asc, eq, gt, gte, inArray, isNull, lte, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db } from '#lib/server/db/client.ts';
import { serverConfigChange, serverConfigEntity, serverConfigVersion } from '../db/schema.ts';
import {
	computeFieldDiffs,
	extractDisplayName,
	type DiffChangeType,
	type FieldDiff,
} from './diff.ts';
import type { ChangeCounts } from './normalize.ts';

export interface VersionEntityDiff {
	entityType: string;
	entityKey: string;
	changeType: 'added' | 'modified' | 'removed';
	displayName: string | null;
	fieldDiffs: FieldDiff[];
}

export async function getVersionChangelog(
	versionId: number,
	entityType?: string,
): Promise<VersionEntityDiff[]> {
	const oldEntity = alias(serverConfigEntity, 'old_entity');
	const newEntity = alias(serverConfigEntity, 'new_entity');

	const conditions = [eq(serverConfigChange.versionId, versionId)];
	if (entityType) {
		conditions.push(eq(serverConfigChange.entityType, entityType));
	}

	const rows = await db
		.select({
			entityType: serverConfigChange.entityType,
			entityKey: serverConfigChange.entityKey,
			changeType: serverConfigChange.changeType,
			oldData: oldEntity.data,
			newData: newEntity.data,
		})
		.from(serverConfigChange)
		.leftJoin(oldEntity, eq(serverConfigChange.oldEntityId, oldEntity.id))
		.leftJoin(newEntity, eq(serverConfigChange.newEntityId, newEntity.id))
		.where(and(...conditions))
		.orderBy(asc(serverConfigChange.entityType), asc(serverConfigChange.entityKey));

	return rows.map((row) => {
		const changeType = row.changeType as 'added' | 'modified' | 'removed';
		const oldData = (row.oldData as Record<string, unknown> | null) ?? null;
		const newData = (row.newData as Record<string, unknown> | null) ?? null;
		const fieldDiffs =
			changeType === 'modified' && oldData && newData ? computeFieldDiffs(oldData, newData) : [];
		return {
			entityType: row.entityType,
			entityKey: row.entityKey,
			changeType,
			displayName: extractDisplayName(newData ?? oldData),
			fieldDiffs,
		};
	});
}

export interface CompareServerConfigVersionsOptions {
	fromVersionId: number;
	toVersionId: number;
	entityType?: string;
	changeType?: DiffChangeType | 'all';
	search?: string;
	offset?: number;
	limit?: number;
	includeSummary?: boolean;
}

export interface CompareServerConfigVersionsPageResult {
	diffs: VersionEntityDiff[];
	totalFilteredCount: number;
	totalDiffCount: number;
	summary?: Record<string, ChangeCounts>;
}

const ENTITY_ID_BATCH_SIZE = 1000;

async function fetchEntityIdBatches<T>(
	ids: number[],
	queryBatch: (batch: number[]) => Promise<T[]>,
): Promise<T[]> {
	if (ids.length === 0) return [];
	const batches: number[][] = [];
	for (let i = 0; i < ids.length; i += ENTITY_ID_BATCH_SIZE) {
		batches.push(ids.slice(i, i + ENTITY_ID_BATCH_SIZE));
	}
	const results = await Promise.all(batches.map(queryBatch));
	return results.flat();
}

export async function compareServerConfigVersionsPage(
	options: CompareServerConfigVersionsOptions,
): Promise<CompareServerConfigVersionsPageResult> {
	const {
		fromVersionId,
		toVersionId,
		entityType,
		changeType = 'all',
		search,
		offset,
		limit,
	} = options;
	const includeSummary = options.includeSummary ?? true;

	if (fromVersionId === toVersionId) {
		return {
			diffs: [],
			totalFilteredCount: 0,
			totalDiffCount: 0,
			...(includeSummary ? { summary: {} } : {}),
		};
	}

	const low = Math.min(fromVersionId, toVersionId);
	const high = Math.max(fromVersionId, toVersionId);
	const isReversed = fromVersionId > toVersionId;

	const filterInSql = !includeSummary && Boolean(entityType);
	const whereClause = filterInSql
		? and(
				gt(serverConfigChange.versionId, low),
				lte(serverConfigChange.versionId, high),
				eq(serverConfigChange.entityType, entityType!),
			)
		: and(gt(serverConfigChange.versionId, low), lte(serverConfigChange.versionId, high));

	const changeRows = await db
		.select({
			versionId: serverConfigChange.versionId,
			entityType: serverConfigChange.entityType,
			entityKey: serverConfigChange.entityKey,
			oldEntityId: serverConfigChange.oldEntityId,
			newEntityId: serverConfigChange.newEntityId,
		})
		.from(serverConfigChange)
		.where(whereClause)
		.orderBy(asc(serverConfigChange.versionId));

	if (changeRows.length === 0) {
		return {
			diffs: [],
			totalFilteredCount: 0,
			totalDiffCount: 0,
			...(includeSummary ? { summary: {} } : {}),
		};
	}

	interface FoldedChange {
		entityType: string;
		entityKey: string;
		firstOldEntityId: number | null;
		lastNewEntityId: number | null;
		changeCount: number;
	}

	const foldedByComposite = new Map<string, FoldedChange>();
	for (const row of changeRows) {
		const composite = `${row.entityType}\0${row.entityKey}`;
		const existing = foldedByComposite.get(composite);
		if (!existing) {
			foldedByComposite.set(composite, {
				entityType: row.entityType,
				entityKey: row.entityKey,
				firstOldEntityId: row.oldEntityId,
				lastNewEntityId: row.newEntityId,
				changeCount: 1,
			});
		} else {
			existing.lastNewEntityId = row.newEntityId;
			existing.changeCount++;
		}
	}

	interface CandidateDiff {
		entityType: string;
		entityKey: string;
		fromEntityId: number | null;
		toEntityId: number | null;
		changeCount: number;
		changeType: DiffChangeType;
	}

	const preHashCandidates: CandidateDiff[] = [];
	const hashCheckEntityIds = new Set<number>();

	for (const entry of foldedByComposite.values()) {
		const fromEntityId = isReversed ? entry.lastNewEntityId : entry.firstOldEntityId;
		const toEntityId = isReversed ? entry.firstOldEntityId : entry.lastNewEntityId;

		if ((fromEntityId === null && toEntityId === null) || fromEntityId === toEntityId) {
			continue;
		}

		let resolvedChangeType: DiffChangeType;
		if (fromEntityId === null) {
			resolvedChangeType = 'added';
		} else if (toEntityId === null) {
			resolvedChangeType = 'removed';
		} else {
			resolvedChangeType = 'modified';
			if (entry.changeCount > 1) {
				hashCheckEntityIds.add(fromEntityId);
				hashCheckEntityIds.add(toEntityId);
			}
		}

		preHashCandidates.push({
			entityType: entry.entityType,
			entityKey: entry.entityKey,
			fromEntityId,
			toEntityId,
			changeCount: entry.changeCount,
			changeType: resolvedChangeType,
		});
	}

	const hashById = new Map<number, string>();
	if (hashCheckEntityIds.size > 0) {
		const hashRows = await fetchEntityIdBatches(Array.from(hashCheckEntityIds), (batch) =>
			db
				.select({
					id: serverConfigEntity.id,
					dataHash: serverConfigEntity.dataHash,
				})
				.from(serverConfigEntity)
				.where(inArray(serverConfigEntity.id, batch)),
		);
		for (const row of hashRows) {
			hashById.set(row.id, row.dataHash);
		}
	}

	const netCandidates: CandidateDiff[] = [];
	for (const candidate of preHashCandidates) {
		if (
			candidate.changeType === 'modified' &&
			candidate.changeCount > 1 &&
			candidate.fromEntityId !== null &&
			candidate.toEntityId !== null &&
			hashById.get(candidate.fromEntityId) === hashById.get(candidate.toEntityId)
		) {
			continue;
		}
		netCandidates.push(candidate);
	}

	const totalDiffCount = netCandidates.length;

	let summary: Record<string, ChangeCounts> | undefined;
	if (includeSummary) {
		summary = {};
		for (const candidate of netCandidates) {
			let counts = summary[candidate.entityType];
			if (!counts) {
				counts = { added: 0, modified: 0, removed: 0 };
				summary[candidate.entityType] = counts;
			}
			counts[candidate.changeType]++;
		}
	}

	let filtered = netCandidates;
	if (entityType && !filterInSql) {
		filtered = filtered.filter((c) => c.entityType === entityType);
	}
	if (changeType && changeType !== 'all') {
		filtered = filtered.filter((c) => c.changeType === changeType);
	}

	const displayNameExpr = sql<
		string | null
	>`COALESCE(NULLIF(${serverConfigEntity.data}->'NameText'->>'En', ''), NULLIF(${serverConfigEntity.data}->>'Name', ''))`;
	const displayNameById = new Map<number, string | null>();

	const q = search?.trim().toLowerCase() ?? '';
	if (q.length > 0 && filtered.length > 0) {
		const directMatches: CandidateDiff[] = [];
		const needNameCheck: CandidateDiff[] = [];
		const nameCheckIds = new Set<number>();

		for (const candidate of filtered) {
			if (
				candidate.entityType.toLowerCase().includes(q) ||
				candidate.entityKey.toLowerCase().includes(q)
			) {
				directMatches.push(candidate);
			} else {
				needNameCheck.push(candidate);
				const targetId = candidate.toEntityId ?? candidate.fromEntityId;
				if (targetId !== null) {
					nameCheckIds.add(targetId);
				}
			}
		}

		if (nameCheckIds.size > 0) {
			const nameRows = await fetchEntityIdBatches(Array.from(nameCheckIds), (batch) =>
				db
					.select({
						id: serverConfigEntity.id,
						displayName: displayNameExpr,
					})
					.from(serverConfigEntity)
					.where(inArray(serverConfigEntity.id, batch)),
			);
			for (const row of nameRows) {
				displayNameById.set(row.id, row.displayName ?? null);
			}

			for (const candidate of needNameCheck) {
				const targetId = candidate.toEntityId ?? candidate.fromEntityId;
				const displayName = targetId !== null ? displayNameById.get(targetId) : null;
				if (displayName && displayName.toLowerCase().includes(q)) {
					directMatches.push(candidate);
				}
			}
		}

		filtered = directMatches;
	}

	filtered.sort((a, b) => {
		if (a.entityType !== b.entityType) {
			return a.entityType < b.entityType ? -1 : 1;
		}
		if (a.entityKey !== b.entityKey) {
			return a.entityKey < b.entityKey ? -1 : 1;
		}
		return 0;
	});

	const totalFilteredCount = filtered.length;
	const safeOffset = Math.max(0, Math.floor(offset ?? 0));
	const pageSlice =
		limit !== undefined && limit > 0
			? filtered.slice(safeOffset, safeOffset + Math.floor(limit))
			: filtered.slice(safeOffset);

	if (pageSlice.length === 0) {
		return {
			diffs: [],
			totalFilteredCount,
			totalDiffCount,
			...(includeSummary ? { summary } : {}),
		};
	}

	const modifiedEntityIds = new Set<number>();
	const displayNameIds = new Set<number>();

	for (const candidate of pageSlice) {
		if (candidate.changeType === 'modified') {
			if (candidate.fromEntityId !== null) modifiedEntityIds.add(candidate.fromEntityId);
			if (candidate.toEntityId !== null) modifiedEntityIds.add(candidate.toEntityId);
		} else {
			const targetId = candidate.toEntityId ?? candidate.fromEntityId;
			if (targetId !== null && !displayNameById.has(targetId)) {
				displayNameIds.add(targetId);
			}
		}
	}

	for (const id of modifiedEntityIds) {
		displayNameIds.delete(id);
	}

	const dataById = new Map<number, Record<string, unknown>>();
	await Promise.all([
		(async () => {
			if (modifiedEntityIds.size === 0) return;
			const rows = await fetchEntityIdBatches(Array.from(modifiedEntityIds), (batch) =>
				db
					.select({
						id: serverConfigEntity.id,
						data: serverConfigEntity.data,
					})
					.from(serverConfigEntity)
					.where(inArray(serverConfigEntity.id, batch)),
			);
			for (const row of rows) {
				dataById.set(row.id, row.data as Record<string, unknown>);
			}
		})(),
		(async () => {
			if (displayNameIds.size === 0) return;
			const rows = await fetchEntityIdBatches(Array.from(displayNameIds), (batch) =>
				db
					.select({
						id: serverConfigEntity.id,
						displayName: displayNameExpr,
					})
					.from(serverConfigEntity)
					.where(inArray(serverConfigEntity.id, batch)),
			);
			for (const row of rows) {
				displayNameById.set(row.id, row.displayName ?? null);
			}
		})(),
	]);

	const diffs: VersionEntityDiff[] = pageSlice.map((candidate) => {
		if (candidate.changeType === 'modified') {
			const fromData =
				candidate.fromEntityId !== null ? (dataById.get(candidate.fromEntityId) ?? null) : null;
			const toData =
				candidate.toEntityId !== null ? (dataById.get(candidate.toEntityId) ?? null) : null;
			return {
				entityType: candidate.entityType,
				entityKey: candidate.entityKey,
				changeType: 'modified',
				displayName: extractDisplayName(toData),
				fieldDiffs: fromData && toData ? computeFieldDiffs(fromData, toData) : [],
			};
		}

		const targetId = candidate.toEntityId ?? candidate.fromEntityId;
		const displayName =
			targetId !== null
				? displayNameById.has(targetId)
					? (displayNameById.get(targetId) ?? null)
					: extractDisplayName(dataById.get(targetId) ?? null)
				: null;

		return {
			entityType: candidate.entityType,
			entityKey: candidate.entityKey,
			changeType: candidate.changeType,
			displayName,
			fieldDiffs: [],
		};
	});

	return {
		diffs,
		totalFilteredCount,
		totalDiffCount,
		...(includeSummary ? { summary } : {}),
	};
}

export async function compareServerConfigVersions(
	fromVersionId: number,
	toVersionId: number,
	entityType?: string,
): Promise<{ diffs: VersionEntityDiff[]; summary: Record<string, ChangeCounts> }> {
	const { diffs, summary } = await compareServerConfigVersionsPage({
		fromVersionId,
		toVersionId,
		entityType,
		includeSummary: true,
	});
	return { diffs, summary: summary ?? {} };
}

export interface EntitySummaryItem {
	entityKey: string;
	displayName: string;
	displayValue: string;
	validFromVersion: number;
}

export async function getVersionEntityCounts(versionId: number): Promise<Record<string, number>> {
	const [row] = await db
		.select({ entityCounts: serverConfigVersion.entityCounts })
		.from(serverConfigVersion)
		.where(eq(serverConfigVersion.id, versionId))
		.limit(1);

	return row?.entityCounts ?? {};
}

export async function listEntitySummariesForVersion(
	entityType: string,
	versionId: number,
): Promise<EntitySummaryItem[]> {
	const rows = await db
		.select({
			entityKey: serverConfigEntity.entityKey,
			validFromVersion: serverConfigEntity.validFromVersion,
			displayName: sql<string>`COALESCE(
				NULLIF(${serverConfigEntity.data}->'NameText'->>'En', ''),
				NULLIF(${serverConfigEntity.data}->>'Name', ''),
				NULLIF(${serverConfigEntity.data}->>'Key', ''),
				NULLIF(${serverConfigEntity.data}->>'Class', ''),
				''
			)`,
			displayValue: sql<string>`COALESCE(${serverConfigEntity.data}->>'Value', '')`,
		})
		.from(serverConfigEntity)
		.where(
			and(
				eq(serverConfigEntity.entityType, entityType),
				lte(serverConfigEntity.validFromVersion, versionId),
				or(
					isNull(serverConfigEntity.validToVersion),
					gte(serverConfigEntity.validToVersion, versionId),
				),
			),
		);

	return rows.sort((a, b) => a.entityKey.localeCompare(b.entityKey, undefined, { numeric: true }));
}

export interface EntityRevisionItem {
	id: number;
	validFromVersion: number;
	validToVersion: number | null;
	data: Record<string, unknown>;
	dataHash: string;
	fieldDiffsFromPrevious: FieldDiff[];
}

export async function getEntityDetailWithHistory(
	entityType: string,
	entityKey: string,
	versionId: number,
): Promise<{
	activeRevision: EntityRevisionItem | null;
	revisions: EntityRevisionItem[];
}> {
	const [rows, visibleVersionRows] = await Promise.all([
		db
			.select({
				id: serverConfigEntity.id,
				validFromVersion: serverConfigEntity.validFromVersion,
				validToVersion: serverConfigEntity.validToVersion,
				data: serverConfigEntity.data,
				dataHash: serverConfigEntity.dataHash,
			})
			.from(serverConfigEntity)
			.where(
				and(
					eq(serverConfigEntity.entityType, entityType),
					eq(serverConfigEntity.entityKey, entityKey),
				),
			)
			.orderBy(asc(serverConfigEntity.validFromVersion)),
		db
			.select({ id: serverConfigVersion.id })
			.from(serverConfigVersion)
			.where(eq(serverConfigVersion.isHidden, false)),
	]);

	const visibleVersionIds = visibleVersionRows.map((v) => v.id);
	const visibleRows =
		visibleVersionIds.length > 0
			? rows.filter((row) =>
					visibleVersionIds.some(
						(vId) =>
							row.validFromVersion <= vId &&
							(row.validToVersion === null || row.validToVersion >= vId),
					),
				)
			: rows;

	const chronological: EntityRevisionItem[] = visibleRows.map((row, idx) => {
		const data = row.data as Record<string, unknown>;
		const prevData = idx > 0 ? (visibleRows[idx - 1].data as Record<string, unknown>) : null;
		return {
			id: row.id,
			validFromVersion: row.validFromVersion,
			validToVersion: row.validToVersion,
			data,
			dataHash: row.dataHash,
			fieldDiffsFromPrevious: prevData ? computeFieldDiffs(prevData, data) : [],
		};
	});

	const revisions = chronological.reverse();
	const activeRevision =
		revisions.find(
			(rev) =>
				rev.validFromVersion <= versionId &&
				(rev.validToVersion === null || rev.validToVersion >= versionId),
		) ?? null;

	return { activeRevision, revisions };
}
