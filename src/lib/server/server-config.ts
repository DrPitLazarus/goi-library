import { createHash } from 'node:crypto';
import { error } from '@sveltejs/kit';
import { and, asc, desc, eq, gte, inArray, isNull, lte, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db } from './db';
import { serverConfigChange, serverConfigEntity, serverConfigVersion } from './db/schema';

export const ENTITY_PREFIX = 'Muse.Goi2.Entity.';
export const IGNORED_ENTITY_TYPES = new Set(['BadWord']);

export const ENTITY_KEY_FIELDS: Record<string, string> = {
	FloatConstant: 'Key',
	SystemConfiguration: 'Key',
	SkillConfig: 'ActivationId',
	AvatarClassSetting: 'Class',
	ClanLevel: 'Level',
};

export const REQUIRED_ENTITY_TYPES = [
	'FloatConstant',
	'SystemConfiguration',
	'Text',
	'SkillConfig',
	'Region',
	'MapGroup',
	'Item',
	'ShipModel',
	'Quest',
	'AvatarClassSetting',
	'Reward',
	'SkillEffectDescriptor',
	'FactionBase',
	'WorldLocation',
	'DifficultyLevel',
	'ClanLevel',
	'WorldItem',
] as const;

const BATCH_SIZE = 500;
const INGEST_ADVISORY_LOCK_ID = 739182465;

export interface ChangeCounts {
	added: number;
	modified: number;
	removed: number;
}

export interface NormalizedEntity {
	entityType: string;
	entityKey: string;
	data: Record<string, unknown>;
	dataHash: string;
}

export interface NormalizedConfigPayload {
	entities: NormalizedEntity[];
	entityCounts: Record<string, number>;
	contentHash: string;
}

export class ConfigValidationError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'ConfigValidationError';
	}
}

export function stripEntityPrefix(rawType: string): string {
	return rawType.startsWith(ENTITY_PREFIX) ? rawType.slice(ENTITY_PREFIX.length) : rawType;
}

export function getEntityKeyField(entityType: string): string {
	return ENTITY_KEY_FIELDS[entityType] ?? 'Id';
}

export function canonicalStringify(value: unknown): string {
	if (value === null || typeof value !== 'object') {
		return JSON.stringify(value);
	}
	if (Array.isArray(value)) {
		return `[${value.map((item) => (item === undefined ? 'null' : canonicalStringify(item))).join(',')}]`;
	}
	const record = value as Record<string, unknown>;
	const keys = Object.keys(record).sort();
	const parts: string[] = [];
	for (const key of keys) {
		const propVal = record[key];
		if (propVal === undefined) continue;
		parts.push(`${JSON.stringify(key)}:${canonicalStringify(propVal)}`);
	}
	return `{${parts.join(',')}}`;
}

export function sha256Hex(input: string | Buffer): string {
	return createHash('sha256').update(input).digest('hex');
}

export function normalizeConfigPayload(rawData: unknown): NormalizedConfigPayload {
	if (!rawData || typeof rawData !== 'object' || Array.isArray(rawData)) {
		throw new ConfigValidationError('Config payload must be a JSON object.');
	}

	const inputRecord = rawData as Record<string, unknown>;
	const byType = new Map<string, unknown[]>();

	for (const [rawKey, rawValue] of Object.entries(inputRecord)) {
		const entityType = stripEntityPrefix(rawKey);
		if (IGNORED_ENTITY_TYPES.has(entityType)) continue;
		if (!Array.isArray(rawValue)) {
			throw new ConfigValidationError(`Expected array for entity type "${entityType}".`);
		}
		if (byType.has(entityType)) {
			throw new ConfigValidationError(`Duplicate entity type "${entityType}" in payload.`);
		}
		byType.set(entityType, rawValue);
	}

	for (const requiredType of REQUIRED_ENTITY_TYPES) {
		const list = byType.get(requiredType);
		if (!list || list.length === 0) {
			throw new ConfigValidationError(
				`Missing or empty required entity type "${requiredType}".`,
			);
		}
	}

	const entities: NormalizedEntity[] = [];
	const entityCounts: Record<string, number> = {};
	const hashLines: string[] = [];

	const sortedTypes = Array.from(byType.keys()).sort();
	for (const entityType of sortedTypes) {
		const items = byType.get(entityType)!;
		const keyField = getEntityKeyField(entityType);
		const seenKeys = new Set<string>();
		entityCounts[entityType] = items.length;

		for (let i = 0; i < items.length; i++) {
			const item = items[i];
			if (!item || typeof item !== 'object' || Array.isArray(item)) {
				throw new ConfigValidationError(
					`Entity "${entityType}[${i}]" must be a JSON object.`,
				);
			}
			const record = item as Record<string, unknown>;
			const rawKeyVal = record[keyField];
			if (rawKeyVal === undefined || rawKeyVal === null || rawKeyVal === '') {
				throw new ConfigValidationError(
					`Entity "${entityType}[${i}]" is missing key field "${keyField}".`,
				);
			}

			const entityKey = String(rawKeyVal);
			if (seenKeys.has(entityKey)) {
				throw new ConfigValidationError(
					`Duplicate key "${entityKey}" (${keyField}) in "${entityType}".`,
				);
			}
			seenKeys.add(entityKey);

			const dataHash = sha256Hex(canonicalStringify(record));
			entities.push({ entityType, entityKey, data: record, dataHash });
			hashLines.push(`${entityType}\0${entityKey}\0${dataHash}`);
		}
	}

	hashLines.sort();
	const contentHash = sha256Hex(hashLines.join('\n'));

	return { entities, entityCounts, contentHash };
}

export async function checkServerConfigHash(rawHash: string) {
	const normalizedHash = rawHash.toLowerCase();
	const [latest] = await db
		.select({
			id: serverConfigVersion.id,
			rawHashes: serverConfigVersion.rawHashes,
		})
		.from(serverConfigVersion)
		.orderBy(desc(serverConfigVersion.id))
		.limit(1);

	if (latest && latest.rawHashes.includes(normalizedHash)) {
		await db
			.update(serverConfigVersion)
			.set({ lastSeenAt: new Date() })
			.where(sql`${serverConfigVersion.id} = ${latest.id}`);
		return { uploadNeeded: false, versionId: latest.id };
	}

	return { uploadNeeded: true, latestVersionId: latest?.id ?? null };
}

export interface IngestServerConfigOptions {
	rawData: unknown;
	rawHash?: string | null;
	dataSetId?: string | null;
	submitterId?: number | null;
	label?: string | null;
	seenAt?: Date | null;
}

export async function ingestServerConfig(opts: IngestServerConfigOptions) {
	const normalized = normalizeConfigPayload(opts.rawData);
	const normalizedRawHash = opts.rawHash ? opts.rawHash.toLowerCase() : null;
	const targetDate = opts.seenAt ?? new Date();

	return await db.transaction(async (tx) => {
		await tx.execute(sql`SELECT pg_advisory_xact_lock(${INGEST_ADVISORY_LOCK_ID})`);

		const [latest] = await tx
			.select()
			.from(serverConfigVersion)
			.orderBy(desc(serverConfigVersion.id))
			.limit(1);

		if (latest && latest.contentHash === normalized.contentHash) {
			const updatedHashes =
				normalizedRawHash && !latest.rawHashes.includes(normalizedRawHash)
					? [...latest.rawHashes, normalizedRawHash]
					: latest.rawHashes;
			const nextLastSeenAt =
				targetDate.getTime() > latest.lastSeenAt.getTime() ? targetDate : latest.lastSeenAt;

			await tx
				.update(serverConfigVersion)
				.set({
					rawHashes: updatedHashes,
					lastSeenAt: nextLastSeenAt,
				})
				.where(sql`${serverConfigVersion.id} = ${latest.id}`);

			return {
				status: 'unchanged' as const,
				versionId: latest.id,
				entityCounts: normalized.entityCounts,
			};
		}

		const activeRows = await tx
			.select({
				id: serverConfigEntity.id,
				entityType: serverConfigEntity.entityType,
				entityKey: serverConfigEntity.entityKey,
				dataHash: serverConfigEntity.dataHash,
			})
			.from(serverConfigEntity)
			.where(isNull(serverConfigEntity.validToVersion));

		const activeMap = new Map<
			string,
			{ id: number; entityType: string; entityKey: string; dataHash: string }
		>();
		for (const row of activeRows) {
			activeMap.set(`${row.entityType}\0${row.entityKey}`, row);
		}

		const changeSummary: Record<string, ChangeCounts> = {};
		const ensureSummary = (entityType: string): ChangeCounts => {
			if (!changeSummary[entityType]) {
				changeSummary[entityType] = { added: 0, modified: 0, removed: 0 };
			}
			return changeSummary[entityType];
		};

		const toInsertEntities: NormalizedEntity[] = [];
		const addedKeys = new Set<string>();
		const modifiedOldByComposite = new Map<string, number>();
		const toCloseEntityIds: number[] = [];
		const removedEntities: Array<{ id: number; entityType: string; entityKey: string }> = [];

		for (const entity of normalized.entities) {
			const composite = `${entity.entityType}\0${entity.entityKey}`;
			const existing = activeMap.get(composite);
			if (!existing) {
				toInsertEntities.push(entity);
				addedKeys.add(composite);
				ensureSummary(entity.entityType).added++;
			} else {
				activeMap.delete(composite);
				if (existing.dataHash !== entity.dataHash) {
					toCloseEntityIds.push(existing.id);
					toInsertEntities.push(entity);
					modifiedOldByComposite.set(composite, existing.id);
					ensureSummary(entity.entityType).modified++;
				}
			}
		}

		for (const leftover of activeMap.values()) {
			toCloseEntityIds.push(leftover.id);
			removedEntities.push({
				id: leftover.id,
				entityType: leftover.entityType,
				entityKey: leftover.entityKey,
			});
			ensureSummary(leftover.entityType).removed++;
		}

		const [insertedVersion] = await tx
			.insert(serverConfigVersion)
			.values({
				contentHash: normalized.contentHash,
				rawHashes: normalizedRawHash ? [normalizedRawHash] : [],
				dataSetId: opts.dataSetId ?? null,
				label: opts.label ?? null,
				firstSeenAt: targetDate,
				lastSeenAt: targetDate,
				submitterId: opts.submitterId ?? null,
				entityCounts: normalized.entityCounts,
				changeSummary,
			})
			.returning({ id: serverConfigVersion.id });

		const newVersionId = insertedVersion.id;

		if (toCloseEntityIds.length > 0) {
			const closedAtVersion = latest ? latest.id : newVersionId - 1;
			for (let i = 0; i < toCloseEntityIds.length; i += BATCH_SIZE) {
				const batch = toCloseEntityIds.slice(i, i + BATCH_SIZE);
				await tx
					.update(serverConfigEntity)
					.set({ validToVersion: closedAtVersion })
					.where(inArray(serverConfigEntity.id, batch));
			}
		}

		const insertedEntityIds = new Map<string, number>();
		for (let i = 0; i < toInsertEntities.length; i += BATCH_SIZE) {
			const batch = toInsertEntities.slice(i, i + BATCH_SIZE);
			const rows = await tx
				.insert(serverConfigEntity)
				.values(
					batch.map((entity) => ({
						entityType: entity.entityType,
						entityKey: entity.entityKey,
						data: entity.data,
						dataHash: entity.dataHash,
						validFromVersion: newVersionId,
						validToVersion: null,
					})),
				)
				.returning({
					id: serverConfigEntity.id,
					entityType: serverConfigEntity.entityType,
					entityKey: serverConfigEntity.entityKey,
				});

			for (const row of rows) {
				insertedEntityIds.set(`${row.entityType}\0${row.entityKey}`, row.id);
			}
		}

		const changeRows: Array<typeof serverConfigChange.$inferInsert> = [];
		for (const composite of addedKeys) {
			const sep = composite.indexOf('\0');
			const entityType = composite.slice(0, sep);
			const entityKey = composite.slice(sep + 1);
			changeRows.push({
				versionId: newVersionId,
				entityType,
				entityKey,
				changeType: 'added',
				oldEntityId: null,
				newEntityId: insertedEntityIds.get(composite) ?? null,
			});
		}

		for (const [composite, oldEntityId] of modifiedOldByComposite) {
			const sep = composite.indexOf('\0');
			const entityType = composite.slice(0, sep);
			const entityKey = composite.slice(sep + 1);
			changeRows.push({
				versionId: newVersionId,
				entityType,
				entityKey,
				changeType: 'modified',
				oldEntityId,
				newEntityId: insertedEntityIds.get(composite) ?? null,
			});
		}

		for (const removed of removedEntities) {
			changeRows.push({
				versionId: newVersionId,
				entityType: removed.entityType,
				entityKey: removed.entityKey,
				changeType: 'removed',
				oldEntityId: removed.id,
				newEntityId: null,
			});
		}

		for (let i = 0; i < changeRows.length; i += BATCH_SIZE) {
			const batch = changeRows.slice(i, i + BATCH_SIZE);
			await tx.insert(serverConfigChange).values(batch);
		}

		return {
			status: 'created' as const,
			versionId: newVersionId,
			changeSummary,
			entityCounts: normalized.entityCounts,
		};
	});
}

export async function listServerConfigVersions() {
	return await db
		.select({
			id: serverConfigVersion.id,
			contentHash: serverConfigVersion.contentHash,
			dataSetId: serverConfigVersion.dataSetId,
			label: serverConfigVersion.label,
			firstSeenAt: serverConfigVersion.firstSeenAt,
			lastSeenAt: serverConfigVersion.lastSeenAt,
			submitterId: serverConfigVersion.submitterId,
			entityCounts: serverConfigVersion.entityCounts,
			changeSummary: serverConfigVersion.changeSummary,
		})
		.from(serverConfigVersion)
		.orderBy(desc(serverConfigVersion.id));
}

export interface ServerConfigVersionSummary {
	id: number;
	label: string | null;
	dataSetId: string | null;
	firstSeenAt: Date;
	lastSeenAt: Date;
}

export async function getServerConfigVersionsSummary(): Promise<ServerConfigVersionSummary[]> {
	return await db
		.select({
			id: serverConfigVersion.id,
			label: serverConfigVersion.label,
			dataSetId: serverConfigVersion.dataSetId,
			firstSeenAt: serverConfigVersion.firstSeenAt,
			lastSeenAt: serverConfigVersion.lastSeenAt,
		})
		.from(serverConfigVersion)
		.orderBy(desc(serverConfigVersion.id));
}

export async function resolveServerConfigVersion(url: URL) {
	const versions = await getServerConfigVersionsSummary();
	if (versions.length === 0) {
		return {
			versions: [] as ServerConfigVersionSummary[],
			selectedVersion: null as ServerConfigVersionSummary | null,
			latestVersion: null as ServerConfigVersionSummary | null,
			isHistoric: false,
		};
	}

	const latestVersion = versions[0];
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
		};
	}

	return {
		versions,
		selectedVersion: latestVersion,
		latestVersion,
		isHistoric: false,
	};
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

export async function getFloatConstantsForVersion(versionId: number) {
	const rows = await getServerConfigEntities<{ Key: string; Value: number }>(
		'FloatConstant',
		versionId,
	);
	return rows.map((row) => ({
		key: row.data.Key,
		value: Number(row.data.Value),
	}));
}
