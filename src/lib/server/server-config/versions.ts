import { error } from '@sveltejs/kit';
import { and, asc, desc, eq, gte, inArray, isNull, lte, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db } from '#lib/server/db/client.ts';
import { serverConfigChange, serverConfigEntity, serverConfigVersion } from '../db/schema.ts';

export async function listServerConfigVersions(options?: { includeHidden?: boolean }) {
	const includeHidden = options?.includeHidden ?? false;
	const baseQuery = db
		.select({
			id: serverConfigVersion.id,
			contentHash: serverConfigVersion.contentHash,
			rawHashes: serverConfigVersion.rawHashes,
			dataSetId: serverConfigVersion.dataSetId,
			label: serverConfigVersion.label,
			isHidden: serverConfigVersion.isHidden,
			firstSeenAt: serverConfigVersion.firstSeenAt,
			lastSeenAt: serverConfigVersion.lastSeenAt,
			submitterId: serverConfigVersion.submitterId,
			entityCounts: serverConfigVersion.entityCounts,
			changeSummary: serverConfigVersion.changeSummary,
		})
		.from(serverConfigVersion);

	return await (includeHidden
		? baseQuery.orderBy(desc(serverConfigVersion.id))
		: baseQuery
				.where(eq(serverConfigVersion.isHidden, false))
				.orderBy(desc(serverConfigVersion.id)));
}

export async function updateServerConfigVersionMetadata(
	versionId: number,
	updates: { label: string | null; dataSetId: string | null },
): Promise<boolean> {
	const updated = await db
		.update(serverConfigVersion)
		.set({
			label: updates.label,
			dataSetId: updates.dataSetId,
		})
		.where(eq(serverConfigVersion.id, versionId))
		.returning({ id: serverConfigVersion.id });
	return updated.length > 0;
}

export async function setServerConfigVersionsHidden(
	versionIds: number[],
	isHidden: boolean,
): Promise<number> {
	if (versionIds.length === 0) return 0;
	const updated = await db
		.update(serverConfigVersion)
		.set({ isHidden })
		.where(inArray(serverConfigVersion.id, versionIds))
		.returning({ id: serverConfigVersion.id });
	return updated.length;
}

export interface ServerConfigVersionSummary {
	id: number;
	label: string | null;
	dataSetId: string | null;
	firstSeenAt: Date;
	lastSeenAt: Date;
}

export async function getServerConfigVersionsSummary(options?: {
	includeHidden?: boolean;
}): Promise<ServerConfigVersionSummary[]> {
	const includeHidden = options?.includeHidden ?? false;
	const baseQuery = db
		.select({
			id: serverConfigVersion.id,
			label: serverConfigVersion.label,
			dataSetId: serverConfigVersion.dataSetId,
			firstSeenAt: serverConfigVersion.firstSeenAt,
			lastSeenAt: serverConfigVersion.lastSeenAt,
		})
		.from(serverConfigVersion);

	return await (includeHidden
		? baseQuery.orderBy(desc(serverConfigVersion.id))
		: baseQuery
				.where(eq(serverConfigVersion.isHidden, false))
				.orderBy(desc(serverConfigVersion.id)));
}

export async function resolveServerConfigVersion(url: URL) {
	const versions = await getServerConfigVersionsSummary();
	if (versions.length === 0) {
		return {
			versions: [] as ServerConfigVersionSummary[],
			selectedVersion: null as ServerConfigVersionSummary | null,
			latestVersion: null as ServerConfigVersionSummary | null,
			isHistoric: false,
			isInitialVersion: false,
		};
	}

	const latestVersion = versions[0];
	const initialVersionId = versions[versions.length - 1].id;
	const vParam = url.searchParams.get('v');
	if (vParam !== null && vParam !== '') {
		if (!/^[1-9]\d*$/.test(vParam)) {
			error(404, 'Invalid server config version.');
		}
		const matched = versions.find((v) => v.id === Number(vParam));
		if (!matched) {
			error(404, 'Server config version not found.');
		}
		return {
			versions,
			selectedVersion: matched,
			latestVersion,
			isHistoric: matched.id !== latestVersion.id,
			isInitialVersion: matched.id === initialVersionId,
		};
	}

	return {
		versions,
		selectedVersion: latestVersion,
		latestVersion,
		isHistoric: false,
		isInitialVersion: latestVersion.id === initialVersionId,
	};
}

export function setServerConfigCacheHeaders(
	setHeaders: (headers: Record<string, string>) => void,
	serverConfig: { selectedVersion: ServerConfigVersionSummary | null; isHistoric: boolean },
) {
	if (serverConfig.isHistoric) {
		setHeaders({
			'cache-control': 'public, max-age=3600, stale-while-revalidate=86400',
		});
	} else if (serverConfig.selectedVersion) {
		setHeaders({
			'cache-control': 'public, max-age=60, stale-while-revalidate=300',
		});
	}
}

export async function getServerConfigEntities<T = Record<string, unknown>>(
	entityType: string,
	versionId: number,
): Promise<Array<{ entityKey: string; data: T }>> {
	const rows = await db
		.select({
			entityKey: serverConfigEntity.entityKey,
			data: serverConfigEntity.data,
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
		)
		.orderBy(asc(serverConfigEntity.entityKey));

	return rows as Array<{ entityKey: string; data: T }>;
}

export async function getEntityChangesForVersion<T = Record<string, unknown>>(
	entityType: string,
	versionId: number,
): Promise<
	Array<{
		entityKey: string;
		changeType: 'added' | 'modified' | 'removed';
		oldData: T | null;
	}>
> {
	const oldEntity = alias(serverConfigEntity, 'old_entity');
	const rows = await db
		.select({
			entityKey: serverConfigChange.entityKey,
			changeType: serverConfigChange.changeType,
			oldData: oldEntity.data,
		})
		.from(serverConfigChange)
		.leftJoin(oldEntity, eq(serverConfigChange.oldEntityId, oldEntity.id))
		.where(
			and(
				eq(serverConfigChange.versionId, versionId),
				eq(serverConfigChange.entityType, entityType),
			),
		)
		.orderBy(asc(serverConfigChange.entityKey));

	return rows as Array<{
		entityKey: string;
		changeType: 'added' | 'modified' | 'removed';
		oldData: T | null;
	}>;
}

export async function getEntityChangeSummaryForVersion(
	entityType: string,
	versionId: number,
): Promise<
	Array<{
		entityKey: string;
		changeType: 'added' | 'modified' | 'removed';
		oldDisplayName: string | null;
	}>
> {
	const oldEntity = alias(serverConfigEntity, 'old_entity');
	const rows = await db
		.select({
			entityKey: serverConfigChange.entityKey,
			changeType: serverConfigChange.changeType,
			oldDisplayName: sql<
				string | null
			>`CASE WHEN ${serverConfigChange.changeType} = 'removed' THEN COALESCE(NULLIF(${oldEntity.data}->'NameText'->>'En', ''), NULLIF(${oldEntity.data}->>'Name', '')) ELSE NULL END`,
		})
		.from(serverConfigChange)
		.leftJoin(oldEntity, eq(serverConfigChange.oldEntityId, oldEntity.id))
		.where(
			and(
				eq(serverConfigChange.versionId, versionId),
				eq(serverConfigChange.entityType, entityType),
			),
		)
		.orderBy(asc(serverConfigChange.entityKey));

	return rows as Array<{
		entityKey: string;
		changeType: 'added' | 'modified' | 'removed';
		oldDisplayName: string | null;
	}>;
}

export async function getEntityChangeTypesForVersion(
	entityType: string,
	versionId: number,
): Promise<
	Array<{
		entityKey: string;
		changeType: 'added' | 'modified' | 'removed';
	}>
> {
	const rows = await db
		.select({
			entityKey: serverConfigChange.entityKey,
			changeType: serverConfigChange.changeType,
		})
		.from(serverConfigChange)
		.where(
			and(
				eq(serverConfigChange.versionId, versionId),
				eq(serverConfigChange.entityType, entityType),
			),
		)
		.orderBy(asc(serverConfigChange.entityKey));

	return rows as Array<{
		entityKey: string;
		changeType: 'added' | 'modified' | 'removed';
	}>;
}
