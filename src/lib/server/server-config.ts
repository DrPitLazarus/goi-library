import { createHash } from 'node:crypto';
import { error } from '@sveltejs/kit';
import { and, asc, desc, eq, gt, gte, inArray, isNull, lt, lte, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db } from './db';
import { serverConfigChange, serverConfigEntity, serverConfigVersion } from './db/schema';
import {
	normalizeDamageType,
	type CalculatorAmmo,
	type CalculatorGun,
} from '$lib/damage-calculator';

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
			oldDisplayName: sql<string | null>`CASE WHEN ${serverConfigChange.changeType} = 'removed' THEN COALESCE(NULLIF(${oldEntity.data}->'NameText'->>'En', ''), NULLIF(${oldEntity.data}->>'Name', '')) ELSE NULL END`,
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

export async function getSystemConfigurationForVersion(versionId: number) {
	const rows = await getServerConfigEntities<{ Key: string; Value: unknown }>(
		'SystemConfiguration',
		versionId,
	);
	return rows.map((row) => ({
		key: row.data.Key,
		value: row.data.Value === null || row.data.Value === undefined ? '' : String(row.data.Value),
	}));
}

export async function getTextForVersion(versionId: number) {
	const rows = await getServerConfigEntities<{ Id: number; Key: string; En?: string }>(
		'Text',
		versionId,
	);
	return rows
		.map((row) => ({
			id: Number(row.data.Id),
			key: row.data.Key ?? '',
			en: row.data.En ?? '',
		}))
		.sort((a, b) => a.id - b.id);
}

interface RawDifficultyModifier {
	Id: number;
	AffectsUnits: string;
	Effect: string;
	Strength: number;
}

interface RawDifficultyLevel {
	Id: number;
	Name: string;
	Public: boolean;
	LevelLowerBound: number;
	LevelUpperBound: number;
	WorldScoreModifier: number;
	EnemyBudgetScale: number;
	HumanTeamModifiers?: RawDifficultyModifier[];
	AITeamModifiers?: RawDifficultyModifier[];
}

export async function getDifficultyLevelsForVersion(versionId: number) {
	const rows = await getServerConfigEntities<RawDifficultyLevel>('DifficultyLevel', versionId);

	const difficultyLevels = rows
		.map((row) => ({
			id: Number(row.data.Id),
			name: row.data.Name,
			public: Boolean(row.data.Public),
			levelLowerBound: Number(row.data.LevelLowerBound),
			levelUpperBound: Number(row.data.LevelUpperBound),
			worldScoreModifier: Number(row.data.WorldScoreModifier),
			enemyBudgetScale: Number(row.data.EnemyBudgetScale),
		}))
		.sort((a, b) => a.worldScoreModifier - b.worldScoreModifier);

	const difficultyLevelsModifiers: Array<{
		difficultyLevelId: number;
		id: number;
		team: 'Human' | 'AI';
		affectsUnits: string;
		effect: string;
		strength: number;
	}> = [];

	for (const row of rows) {
		const levelId = Number(row.data.Id);
		for (const mod of row.data.HumanTeamModifiers ?? []) {
			difficultyLevelsModifiers.push({
				difficultyLevelId: levelId,
				id: Number(mod.Id),
				team: 'Human',
				affectsUnits: mod.AffectsUnits,
				effect: mod.Effect,
				strength: Number(mod.Strength),
			});
		}
		for (const mod of row.data.AITeamModifiers ?? []) {
			difficultyLevelsModifiers.push({
				difficultyLevelId: levelId,
				id: Number(mod.Id),
				team: 'AI',
				affectsUnits: mod.AffectsUnits,
				effect: mod.Effect,
				strength: Number(mod.Strength),
			});
		}
	}

	difficultyLevelsModifiers.sort((a, b) => {
		const teamCmp = b.team.localeCompare(a.team);
		if (teamCmp !== 0) return teamCmp;
		const unitsCmp = a.affectsUnits.localeCompare(b.affectsUnits);
		if (unitsCmp !== 0) return unitsCmp;
		return a.effect.localeCompare(b.effect);
	});

	return { difficultyLevels, difficultyLevelsModifiers };
}

export interface RawSkillConfig {
	ActivationId: number;
	Name: string;
	NameText?: { Id?: number; Key?: string; En?: string };
	DescriptionText?: { Id?: number; Key?: string; En?: string };
	CooldownTime: number;
	Context: string;
	Range: string;
	Type: string;
	Public: boolean;
	CoopOnly: boolean;
	DefaultUnlocked: boolean;
	GoldenAssetId: number;
	Effects?: Array<{
		Id: number;
		ActivationId: number;
		UnlockLevel: number;
		Type: string;
		Duration: number;
		Strength: number;
		Scale: number;
	}>;
	SpecialAbility?: {
		Id: number;
		ActivationId: number;
		ClassName: string;
		CooldownTime: number;
		Duration: number;
		ShipwideDisplay: boolean;
		Params?: Record<string, unknown>;
	} | null;
}

export async function getSkillsForVersion(versionId: number) {
	const rows = await getServerConfigEntities<RawSkillConfig>('SkillConfig', versionId);

	const skillConfig = rows
		.map((row) => ({
			activationId: Number(row.data.ActivationId),
			name: row.data.Name,
			cooldownTime: Number(row.data.CooldownTime),
			context: row.data.Context,
			range: row.data.Range,
			type: row.data.Type,
			public: Boolean(row.data.Public),
			coopOnly: Boolean(row.data.CoopOnly),
			defaultUnlocked: Boolean(row.data.DefaultUnlocked),
			goldenAssetId: Number(row.data.GoldenAssetId),
			specialAbilityId:
				row.data.SpecialAbility != null ? Number(row.data.SpecialAbility.Id) : null,
			nameEn: row.data.NameText?.En ?? '',
			descriptionEn: row.data.DescriptionText?.En ?? '',
		}))
		.sort((a, b) => a.activationId - b.activationId);

	const effects: Array<{
		activationId: number;
		unlockLevel: number;
		type: string;
		duration: number;
		strength: number;
		scale: number;
	}> = [];

	const specialAbilities: Array<{
		id: number;
		activationId: number;
		className: string;
		cooldownTime: number;
		duration: number;
		shipwideDisplay: boolean;
	}> = [];

	const specialAbilitiesParams: Array<{
		specialAbilityId: number;
		key: string;
		value: string;
	}> = [];

	for (const row of rows) {
		for (const eff of row.data.Effects ?? []) {
			effects.push({
				activationId: Number(eff.ActivationId),
				unlockLevel: Number(eff.UnlockLevel),
				type: eff.Type,
				duration: Number(eff.Duration),
				strength: Number(eff.Strength),
				scale: Number(eff.Scale),
			});
		}

		const sa = row.data.SpecialAbility;
		if (sa != null) {
			specialAbilities.push({
				id: Number(sa.Id),
				activationId: Number(sa.ActivationId),
				className: sa.ClassName,
				cooldownTime: Number(sa.CooldownTime),
				duration: Number(sa.Duration),
				shipwideDisplay: Boolean(sa.ShipwideDisplay),
			});

			for (const [k, v] of Object.entries(sa.Params ?? {})) {
				specialAbilitiesParams.push({
					specialAbilityId: Number(sa.Id),
					key: k,
					value: v === null || v === undefined ? '' : String(v),
				});
			}
		}
	}

	effects.sort((a, b) => a.type.localeCompare(b.type));

	return { skillConfig, effects, specialAbilities, specialAbilitiesParams };
}

export interface RawConfigItem {
	Id: number | string;
	Type: string;
	Name: string;
	NameText?: { En?: string };
	DescriptionText?: { En?: string };
	TitleText?: { En?: string };
	Workshop?: boolean;
	DecorationType?: string;
}

export async function getItemsForVersion(versionId: number) {
	const rows = await getServerConfigEntities<RawConfigItem>('Item', versionId);
	return rows.map((row) => row.data).sort((a, b) => Number(a.Id) - Number(b.Id));
}

export async function getItemsByTypeForVersion(
	versionId: number,
	itemType: string,
): Promise<RawConfigItem[]> {
	const rows = await db
		.select({ data: serverConfigEntity.data })
		.from(serverConfigEntity)
		.where(
			and(
				eq(serverConfigEntity.entityType, 'Item'),
				lte(serverConfigEntity.validFromVersion, versionId),
				or(
					isNull(serverConfigEntity.validToVersion),
					gte(serverConfigEntity.validToVersion, versionId),
				),
				sql`${serverConfigEntity.data}->>'Type' = ${itemType}`,
			),
		);
	return rows
		.map((row) => row.data as RawConfigItem)
		.sort((a, b) => Number(a.Id) - Number(b.Id));
}

export async function getItemsByDecorationTypeForVersion(
	versionId: number,
	decorationType: string,
): Promise<RawConfigItem[]> {
	const rows = await db
		.select({ data: serverConfigEntity.data })
		.from(serverConfigEntity)
		.where(
			and(
				eq(serverConfigEntity.entityType, 'Item'),
				lte(serverConfigEntity.validFromVersion, versionId),
				or(
					isNull(serverConfigEntity.validToVersion),
					gte(serverConfigEntity.validToVersion, versionId),
				),
				sql`${serverConfigEntity.data}->>'DecorationType' = ${decorationType}`,
			),
		);
	return rows
		.map((row) => row.data as RawConfigItem)
		.sort((a, b) => Number(a.Id) - Number(b.Id));
}

export async function getSkillConfigsRawForVersion(versionId: number) {
	const rows = await getServerConfigEntities<RawSkillConfig>('SkillConfig', versionId);
	return rows
		.map((row) => row.data)
		.sort((a, b) => Number(a.ActivationId) - Number(b.ActivationId));
}

export interface RawAvatarClassSetting {
	Class: string;
	Titles?: Array<{ Class: string; TitleText?: { En?: string } }>;
}

export async function getAvatarClassSettingsForVersion(versionId: number) {
	const rows = await getServerConfigEntities<RawAvatarClassSetting>(
		'AvatarClassSetting',
		versionId,
	);
	return rows.map((row) => row.data);
}

export async function getLatestWorldLocations() {
	const [latest] = await db
		.select({ id: serverConfigVersion.id })
		.from(serverConfigVersion)
		.orderBy(desc(serverConfigVersion.id))
		.limit(1);

	if (!latest) return null;
	const rows = await getServerConfigEntities('WorldLocation', latest.id);
	return rows.map((row) => row.data);
}

export interface FieldDiff {
	path: string;
	oldValue: unknown;
	newValue: unknown;
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
	return val !== null && typeof val === 'object' && !Array.isArray(val);
}

const ARRAY_KEY_CANDIDATES = ['Id', 'Key', 'Slot', 'Level', 'Class'] as const;

function detectArrayKeyField(arrA: unknown[], arrB: unknown[]): string | null {
	if (arrA.length === 0 && arrB.length === 0) return null;
	const checkAll = (arr: unknown[], field: string): boolean => {
		const seen = new Set<string>();
		for (const item of arr) {
			if (!isPlainObject(item)) return false;
			const val = item[field];
			if (val === undefined || val === null || val === '' || typeof val === 'object') {
				return false;
			}
			const key = String(val);
			if (seen.has(key)) return false;
			seen.add(key);
		}
		return true;
	};

	for (const candidate of ARRAY_KEY_CANDIDATES) {
		if (checkAll(arrA, candidate) && checkAll(arrB, candidate)) {
			return candidate;
		}
	}
	return null;
}

function deepEqual(a: unknown, b: unknown): boolean {
	if (Object.is(a, b)) return true;
	if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') {
		return false;
	}
	if (Array.isArray(a) || Array.isArray(b)) {
		if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) {
			return false;
		}
		for (let i = 0; i < a.length; i++) {
			const itemA = a[i] === undefined ? null : a[i];
			const itemB = b[i] === undefined ? null : b[i];
			if (!deepEqual(itemA, itemB)) return false;
		}
		return true;
	}
	const recA = a as Record<string, unknown>;
	const recB = b as Record<string, unknown>;
	const keysA = Object.keys(recA).filter((k) => recA[k] !== undefined);
	const keysB = Object.keys(recB).filter((k) => recB[k] !== undefined);
	if (keysA.length !== keysB.length) return false;
	for (const k of keysA) {
		if (!Object.prototype.hasOwnProperty.call(recB, k) || recB[k] === undefined) return false;
		if (!deepEqual(recA[k], recB[k])) return false;
	}
	return true;
}

function extractDisplayName(obj: Record<string, unknown> | null): string | null {
	if (!obj) return null;
	const nameText = obj.NameText as { En?: unknown } | undefined;
	if (nameText && typeof nameText.En === 'string' && nameText.En.length > 0) {
		return nameText.En;
	}
	if (typeof obj.Name === 'string' && obj.Name.length > 0) {
		return obj.Name;
	}
	return null;
}

export function computeFieldDiffs(
	oldObj: unknown,
	newObj: unknown,
	prefix = '',
	maxDepth = 8,
	depth = 0,
): FieldDiff[] {
	if (deepEqual(oldObj, newObj)) {
		return [];
	}

	if (depth < maxDepth && isPlainObject(oldObj) && isPlainObject(newObj)) {
		const keys = Array.from(new Set([...Object.keys(oldObj), ...Object.keys(newObj)])).sort();
		const diffs: FieldDiff[] = [];
		for (const key of keys) {
			const nextPath = prefix ? `${prefix}.${key}` : key;
			diffs.push(...computeFieldDiffs(oldObj[key], newObj[key], nextPath, maxDepth, depth + 1));
		}
		return diffs;
	}

	if (depth < maxDepth && Array.isArray(oldObj) && Array.isArray(newObj)) {
		const keyField = detectArrayKeyField(oldObj, newObj);
		const diffs: FieldDiff[] = [];

		if (keyField) {
			const oldMap = new Map<string, Record<string, unknown>>();
			const newMap = new Map<string, Record<string, unknown>>();
			for (const item of oldObj) {
				const rec = item as Record<string, unknown>;
				oldMap.set(String(rec[keyField]), rec);
			}
			for (const item of newObj) {
				const rec = item as Record<string, unknown>;
				newMap.set(String(rec[keyField]), rec);
			}

			const allKeys = [...oldMap.keys()];
			for (const k of newMap.keys()) {
				if (!oldMap.has(k)) allKeys.push(k);
			}

			for (const key of allKeys) {
				const segment = `${prefix}[${keyField}=${key}]`;
				const oldItem = oldMap.get(key);
				const newItem = newMap.get(key);
				if (oldItem === undefined) {
					diffs.push({ path: segment, oldValue: undefined, newValue: newItem });
				} else if (newItem === undefined) {
					diffs.push({ path: segment, oldValue: oldItem, newValue: undefined });
				} else {
					diffs.push(...computeFieldDiffs(oldItem, newItem, segment, maxDepth, depth + 1));
				}
			}
			return diffs;
		}

		const maxLen = Math.max(oldObj.length, newObj.length);
		for (let i = 0; i < maxLen; i++) {
			const segment = `${prefix}[${i}]`;
			if (i >= oldObj.length) {
				diffs.push({ path: segment, oldValue: undefined, newValue: newObj[i] });
			} else if (i >= newObj.length) {
				diffs.push({ path: segment, oldValue: oldObj[i], newValue: undefined });
			} else {
				diffs.push(...computeFieldDiffs(oldObj[i], newObj[i], segment, maxDepth, depth + 1));
			}
		}
		return diffs;
	}

	return [{ path: prefix || '(value)', oldValue: oldObj, newValue: newObj }];
}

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

export type DiffChangeType = 'added' | 'modified' | 'removed';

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
	const { fromVersionId, toVersionId, entityType, changeType = 'all', search, offset, limit } =
		options;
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

	const displayNameExpr = sql<string | null>`COALESCE(NULLIF(${serverConfigEntity.data}->'NameText'->>'En', ''), NULLIF(${serverConfigEntity.data}->>'Name', ''))`;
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

interface RawShipVector3 {
	X?: number;
	Y?: number;
	Z?: number;
}

interface RawShipPart {
	Id?: number;
	Type?: string;
	Name?: string;
	MaxHealth?: number;
	Weight?: number;
	Drag?: number;
	ArmorNum?: number;
	Boxes?: unknown[];
	DamageResistance?: number;
	DisableAfterStage?: number;
	_type?: string;
}

interface RawShipSlot {
	SlotSize?: string;
	SlotType?: string;
	Position?: RawShipVector3;
	Orientation?: RawShipVector3;
	DamageResistance?: number;
}

interface RawShipDefaultEngine {
	Id?: number;
	GameType?: string;
	Slot?: string;
	Engine?: { Id?: number };
}

interface RawShipDefaultGun {
	Id?: number;
	GameType?: string;
	LoadoutIndex?: number;
	Slot?: string;
	Gun?: { Id?: number };
}

interface RawShipModel {
	Id: number;
	Name: string;
	CoopOnly?: boolean;
	NameText?: { En?: string };
	DescriptionText?: { En?: string };
	FullDescriptionText?: { En?: string };
	Difficulty?: string;
	MaxAltitude?: number;
	CrewLimit?: number;
	BaseSetting?: {
		Lift?: number;
		Drag?: number;
		AngularDrag?: number;
		VerticalDrag?: number;
		LateralDrag?: number;
		HullWeight?: number;
		InertialBoundsExtents?: RawShipVector3;
	};
	Parts?: RawShipPart[];
	Slots?: Record<string, RawShipSlot>;
	DefaultEngines?: RawShipDefaultEngine[];
	DefaultGuns?: RawShipDefaultGun[];
}

interface RawShipItem extends RawConfigItem {
	Size?: string;
	MaxSpeed?: number;
	MaxHealth?: number;
	MaxAmmunition?: number;
	CooldownTime?: number;
	ReloadTime?: number;
	Range?: number;
	MinYawDegrees?: number;
	MaxYawDegrees?: number;
	MinPitchDegrees?: number;
	MaxPitchDegrees?: number;
	DefaultAmmunition?: {
		DirectHit?: { Type?: string; Amount?: number };
		BurstHit?: { Type?: string; Amount?: number };
	};
}

export interface ShipModelEngineView {
	slot: string;
	gameType: string;
	engineId: number;
	name: string;
	nameEn: string;
	size: string;
	maxSpeed: number;
	maxHealth: number;
	slotSize: string;
	positionX: number;
	damageResistance: number;
}

export interface ShipModelGunSlotView {
	slot: string;
	size: string;
	facingYaw: number;
	positionX: number;
	positionZ: number;
	damageResistance: number;
}

export interface ShipModelGunView {
	slot: string;
	gunId: number;
	name: string;
	nameEn: string;
	size: string;
	maxHealth: number;
	damageResistance: number;
	facingYaw: number;
	positionX: number;
	positionZ: number;
	yawMin: number;
	yawMax: number;
	pitchMin: number;
	pitchMax: number;
	clipSize: number;
	cooldownTime: number;
	reloadTime: number;
	range: number;
	directType: string;
	directAmount: number;
	burstType: string;
	burstAmount: number;
}

export interface ShipModelPartView {
	id: number;
	name: string;
	type: string;
	entityType: string;
	maxHealth: number;
	armorNum: number;
	weight: number;
	drag: number;
	damageResistance: number;
	disableAfterStage: number;
	boxCount: number;
}

export interface ShipModelView {
	id: number;
	name: string;
	nameEn: string;
	descriptionEn: string;
	difficulty: string;
	coopOnly: boolean;
	isPlayerShip: boolean;
	crewLimit: number;
	maxAltitude: number;
	extentsX: number;
	extentsZ: number;
	massTonnes: number;
	topSpeed: number;
	acceleration: number;
	turnSpeed: number;
	turnAcceleration: number;
	verticalSpeed: number;
	verticalAcceleration: number;
	hullHealth: number;
	armorHealth: number;
	balloonHealth: number;
	rebuildRequired: number;
	engines: ShipModelEngineView[];
	gunSlots: ShipModelGunSlotView[];
	guns: ShipModelGunView[];
	parts: ShipModelPartView[];
}

function isPlayerShipName(name: string): boolean {
	return name.startsWith('small_') || name.startsWith('med_');
}

function normalizeYawDegrees(raw: number): number {
	if (!Number.isFinite(raw)) return 0;
	let deg = (((raw + 180) % 360) + 360) % 360 - 180;
	if (deg === -180) deg = 180;
	return Object.is(deg, -0) ? 0 : deg;
}

const GUN_SLOT_SIZE_RANK: Record<string, number> = {
	SMALL: 0,
	MEDIUM: 1,
	LARGE: 2,
	AI_TINY: 3,
	AI_SMALL: 4,
	AI_MEDIUM: 5,
	AI_LARGE: 6,
};

function compareShipGunSlots(
	aSlotName: string,
	aSize: string,
	bSlotName: string,
	bSize: string,
	slots: Record<string, RawShipSlot>,
): number {
	const sizeDiff = (GUN_SLOT_SIZE_RANK[bSize] ?? -1) - (GUN_SLOT_SIZE_RANK[aSize] ?? -1);
	if (sizeDiff !== 0) return sizeDiff;

	const posA = slots[aSlotName]?.Position;
	const posB = slots[bSlotName]?.Position;

	const zDiff = Number(posB?.Z ?? 0) - Number(posA?.Z ?? 0);
	if (zDiff !== 0) return zDiff;

	const xDiff = Number(posB?.X ?? 0) - Number(posA?.X ?? 0);
	if (xDiff !== 0) return xDiff;

	const yDiff = Number(posA?.Y ?? 0) - Number(posB?.Y ?? 0);
	if (yDiff !== 0) return yDiff;

	if (aSlotName !== bSlotName) return aSlotName < bSlotName ? -1 : 1;
	return 0;
}

const SHIP_REBUILD_FLOAT_KEYS = [
	'RebuildBaseHits',
	'RebuildHitsHealthMultiplier',
	'HullArmorRebuildMultiplier',
] as const;

const SHIP_MODELS_CACHE_MAX = 10;
const shipModelsVersionCache = new Map<number, ShipModelView[]>();

export async function getShipModelsForVersion(
	versionId: number,
	isLatestVersion = false,
): Promise<ShipModelView[]> {
	const cached = shipModelsVersionCache.get(versionId);
	if (cached) {
		return cached;
	}

	const versionCondition = isLatestVersion
		? isNull(serverConfigEntity.validToVersion)
		: and(
				lte(serverConfigEntity.validFromVersion, versionId),
				or(
					isNull(serverConfigEntity.validToVersion),
					gte(serverConfigEntity.validToVersion, versionId),
				),
			);

	const t0 = performance.now();
	const [shipRows, floatRows] = await Promise.all([
		db
			.select({ data: serverConfigEntity.data })
			.from(serverConfigEntity)
			.where(and(eq(serverConfigEntity.entityType, 'ShipModel'), versionCondition))
			.orderBy(asc(serverConfigEntity.entityKey)),
		db
			.select({
				entityKey: serverConfigEntity.entityKey,
				value: sql<number>`COALESCE((${serverConfigEntity.data}->>'Value')::double precision, 0)`,
			})
			.from(serverConfigEntity)
			.where(
				and(
					eq(serverConfigEntity.entityType, 'FloatConstant'),
					inArray(serverConfigEntity.entityKey, [...SHIP_REBUILD_FLOAT_KEYS]),
					versionCondition,
				),
			),
	]);
	const shipsAndFloatsMs = Math.round(performance.now() - t0);

	const parsedShipModels: RawShipModel[] = shipRows.map((row) => row.data as RawShipModel);

	const referencedItemKeysSet = new Set<string>();
	for (const ship of parsedShipModels) {
		const rawEngines = Array.isArray(ship.DefaultEngines) ? ship.DefaultEngines : [];
		for (const eng of rawEngines) {
			const engineId = Number(eng.Engine?.Id ?? 0);
			if (engineId > 0) referencedItemKeysSet.add(String(engineId));
		}
		if (!isPlayerShipName(ship.Name)) {
			const rawGuns = Array.isArray(ship.DefaultGuns) ? ship.DefaultGuns : [];
			for (const gun of rawGuns) {
				const gunId = Number(gun.Gun?.Id ?? 0);
				if (gunId > 0) referencedItemKeysSet.add(String(gunId));
			}
		}
	}

	const referencedItemKeys = Array.from(referencedItemKeysSet);
	const tItems = performance.now();
	const itemRows =
		referencedItemKeys.length > 0
			? await db
					.select({ data: serverConfigEntity.data })
					.from(serverConfigEntity)
					.where(
						and(
							eq(serverConfigEntity.entityType, 'Item'),
							inArray(serverConfigEntity.entityKey, referencedItemKeys),
							versionCondition,
						),
					)
			: [];
	const itemsMs = Math.round(performance.now() - tItems);

	const tTransform = performance.now();
	const engineItemsById = new Map<string, RawShipItem>();
	const gunItemsById = new Map<string, RawShipItem>();
	for (const row of itemRows) {
		const item = row.data as RawShipItem;
		if (item.Type === 'ENGINE') {
			engineItemsById.set(String(item.Id), item);
		} else if (item.Type === 'GUN') {
			gunItemsById.set(String(item.Id), item);
		}
	}

	const fcMap = new Map<string, number>();
	for (const fc of floatRows) {
		fcMap.set(fc.entityKey, Number(fc.value));
	}
	const rebuildBaseHits = fcMap.get('RebuildBaseHits') ?? 3;
	const rebuildHitsHealthMultiplier = fcMap.get('RebuildHitsHealthMultiplier') ?? 0.017;
	const hullArmorRebuildMultiplier = fcMap.get('HullArmorRebuildMultiplier') ?? 3;

	const RAD_TO_DEG = 57.29578;

	const ships: ShipModelView[] = parsedShipModels.map((ship) => {
		const base = ship.BaseSetting ?? {};
		const slots = ship.Slots ?? {};
		const rawEngines = Array.isArray(ship.DefaultEngines) ? ship.DefaultEngines : [];

		const skirmishEngines = rawEngines.filter((e) => e.GameType === 'Skirmish');
		const selectedRawEngines: RawShipDefaultEngine[] = [];
		if (skirmishEngines.length > 0) {
			selectedRawEngines.push(...skirmishEngines);
		} else {
			const seenSlots = new Set<string>();
			for (const eng of rawEngines) {
				const slotName = eng.Slot ?? '';
				if (seenSlots.has(slotName)) continue;
				seenSlots.add(slotName);
				selectedRawEngines.push(eng);
			}
		}

		const engines: ShipModelEngineView[] = selectedRawEngines
			.map((eng) => {
				const slotName = eng.Slot ?? '';
				const slot = slots[slotName];
				const engineId = Number(eng.Engine?.Id ?? 0);
				const item = engineItemsById.get(String(engineId));
				return {
					slot: slotName,
					gameType: eng.GameType ?? '',
					engineId,
					name: item?.Name ?? `Engine #${engineId}`,
					nameEn: item?.NameText?.En || item?.Name || `Engine #${engineId}`,
					size: item?.Size ?? slot?.SlotSize ?? '',
					maxSpeed: Number(item?.MaxSpeed ?? 0),
					maxHealth: Number(item?.MaxHealth ?? 0),
					slotSize: slot?.SlotSize ?? '',
					positionX: Number(slot?.Position?.X ?? 0),
					damageResistance: Number(slot?.DamageResistance ?? 0),
				};
			})
			.sort((a, b) => a.slot.localeCompare(b.slot));

		const hullWeight = Number(base.HullWeight ?? 0);
		const massTonnes = hullWeight / 1000;
		const lift = Number(base.Lift ?? 0);
		const drag = Number(base.Drag ?? 0);
		const angularDrag = Number(base.AngularDrag ?? 0);
		const verticalDrag = Number(base.VerticalDrag ?? 0);
		const extX = Number(base.InertialBoundsExtents?.X ?? 0);
		const extZ = Number(base.InertialBoundsExtents?.Z ?? 0);
		const momentOfInertia = (hullWeight * (extX * extX + extZ * extZ)) / 5;

		let totalThrust = 0;
		let totalTorque = 0;
		for (const eng of engines) {
			totalThrust += eng.maxSpeed;
			totalTorque += eng.maxSpeed * Math.abs(eng.positionX);
		}

		const topSpeed = totalThrust > 0 && drag > 0 ? Math.sqrt(totalThrust / (222 * drag)) : 0;
		const acceleration = totalThrust > 0 && hullWeight > 0 ? totalThrust / hullWeight : 0;
		const turnSpeed =
			totalTorque > 0 && angularDrag > 0
				? Math.sqrt((totalTorque * RAD_TO_DEG) / (444444 * angularDrag))
				: 0;
		const turnAcceleration =
			totalTorque > 0 && momentOfInertia > 0
				? (totalTorque / momentOfInertia) * RAD_TO_DEG
				: 0;
		const verticalSpeed =
			lift > 0 && verticalDrag > 0 ? Math.sqrt(lift / (4444 * verticalDrag)) : 0;
		const verticalAcceleration = lift > 0 && hullWeight > 0 ? lift / hullWeight : 0;

		const rawParts = Array.isArray(ship.Parts) ? ship.Parts : [];
		const parts: ShipModelPartView[] = rawParts.map((p) => ({
			id: Number(p.Id ?? 0),
			name: p.Name ?? '',
			type: p.Type ?? '',
			entityType: stripEntityPrefix(p._type ?? ''),
			maxHealth: Number(p.MaxHealth ?? 0),
			armorNum: Number(p.ArmorNum ?? 0),
			weight: Number(p.Weight ?? 0),
			drag: Number(p.Drag ?? 0),
			damageResistance: Number(p.DamageResistance ?? 0),
			disableAfterStage: Number(p.DisableAfterStage ?? 0),
			boxCount: Array.isArray(p.Boxes) ? p.Boxes.length : 0,
		}));

		const riggingParts = parts.filter((p) => p.type === 'RIGGING');
		const zeppelinParts = parts.filter((p) => p.type === 'ZEPPELIN');
		const hullHealth = riggingParts.reduce((sum, p) => sum + p.armorNum, 0);
		const armorHealth = riggingParts.reduce((sum, p) => sum + p.maxHealth, 0);
		const balloonHealth = zeppelinParts.reduce((sum, p) => sum + p.maxHealth, 0);
		const rebuildRequired =
			armorHealth > 0
				? Math.floor(
						(rebuildBaseHits + armorHealth * rebuildHitsHealthMultiplier) *
							hullArmorRebuildMultiplier,
					)
				: 0;

		const isPlayerShip = isPlayerShipName(ship.Name);

		const gunSlots: ShipModelGunSlotView[] = Object.entries(slots)
			.filter(([, slot]) => slot.SlotType === 'GUN')
			.map(([slotName, slot]) => ({
				slot: slotName,
				size: slot.SlotSize ?? '',
				facingYaw: normalizeYawDegrees(Number(slot.Orientation?.Y ?? 0)),
				positionX: Number(slot.Position?.X ?? 0),
				positionZ: Number(slot.Position?.Z ?? 0),
				damageResistance: Number(slot.DamageResistance ?? 0),
			}))
			.sort((a, b) => compareShipGunSlots(a.slot, a.size, b.slot, b.size, slots));

		let guns: ShipModelGunView[] = [];
		if (!isPlayerShip) {
			const rawGuns = Array.isArray(ship.DefaultGuns) ? ship.DefaultGuns : [];
			const loadoutZeroGuns = rawGuns.filter((g) => (g.LoadoutIndex ?? 0) === 0);
			const skirmishGuns = loadoutZeroGuns.filter((g) => g.GameType === 'Skirmish');
			const candidateGuns = skirmishGuns.length > 0 ? skirmishGuns : loadoutZeroGuns;
			const seenGunSlots = new Set<string>();
			const selectedRawGuns: RawShipDefaultGun[] = [];
			for (const gun of candidateGuns) {
				const slotName = gun.Slot ?? '';
				if (seenGunSlots.has(slotName)) continue;
				seenGunSlots.add(slotName);
				selectedRawGuns.push(gun);
			}

			guns = selectedRawGuns
				.map((gun) => {
					const slotName = gun.Slot ?? '';
					const slot = slots[slotName];
					const gunId = Number(gun.Gun?.Id ?? 0);
					const item = gunItemsById.get(String(gunId));
					return {
						slot: slotName,
						gunId,
						name: item?.Name ?? `Gun #${gunId}`,
						nameEn: item?.NameText?.En || item?.Name || `Gun #${gunId}`,
						size: item?.Size ?? slot?.SlotSize ?? '',
						maxHealth: Number(item?.MaxHealth ?? 0),
						damageResistance: Number(slot?.DamageResistance ?? 0),
						facingYaw: normalizeYawDegrees(Number(slot?.Orientation?.Y ?? 0)),
						positionX: Number(slot?.Position?.X ?? 0),
						positionZ: Number(slot?.Position?.Z ?? 0),
						yawMin: Number(item?.MinYawDegrees ?? 0),
						yawMax: Number(item?.MaxYawDegrees ?? 0),
						pitchMin: Number(item?.MinPitchDegrees ?? 0),
						pitchMax: Number(item?.MaxPitchDegrees ?? 0),
						clipSize: Number(item?.MaxAmmunition ?? 0),
						cooldownTime: Number(item?.CooldownTime ?? 0),
						reloadTime: Number(item?.ReloadTime ?? 0),
						range: Number(item?.Range ?? 0),
						directType: item?.DefaultAmmunition?.DirectHit?.Type ?? '',
						directAmount: Number(item?.DefaultAmmunition?.DirectHit?.Amount ?? 0),
						burstType: item?.DefaultAmmunition?.BurstHit?.Type ?? '',
						burstAmount: Number(item?.DefaultAmmunition?.BurstHit?.Amount ?? 0),
					};
				})
				.sort((a, b) =>
					compareShipGunSlots(
						a.slot,
						slots[a.slot]?.SlotSize ?? a.size,
						b.slot,
						slots[b.slot]?.SlotSize ?? b.size,
						slots,
					),
				);
		}

		return {
			id: Number(ship.Id),
			name: ship.Name,
			nameEn: ship.NameText?.En || '',
			descriptionEn: ship.DescriptionText?.En || '',
			difficulty: ship.Difficulty ?? '',
			coopOnly: Boolean(ship.CoopOnly),
			isPlayerShip,
			crewLimit: Number(ship.CrewLimit ?? 0),
			maxAltitude: Number(ship.MaxAltitude ?? 0),
			extentsX: extX,
			extentsZ: extZ,
			massTonnes,
			topSpeed,
			acceleration,
			turnSpeed,
			turnAcceleration,
			verticalSpeed,
			verticalAcceleration,
			hullHealth,
			armorHealth,
			balloonHealth,
			rebuildRequired,
			engines,
			gunSlots,
			guns,
			parts,
		};
	});

	ships.sort((a, b) => {
		const playerDiff = Number(b.isPlayerShip) - Number(a.isPlayerShip);
		if (playerDiff !== 0) return playerDiff;
		return a.id - b.id;
	});

	const transformMs = Math.round(performance.now() - tTransform);
	console.log(
		`[getShipModelsForVersion v${versionId}] ships+floats=${shipsAndFloatsMs}ms (${shipRows.length} ships), items=${itemsMs}ms (${itemRows.length} items), transform=${transformMs}ms`,
	);

	if (shipModelsVersionCache.size >= SHIP_MODELS_CACHE_MAX) {
		const oldestKey = shipModelsVersionCache.keys().next().value;
		if (oldestKey !== undefined) {
			shipModelsVersionCache.delete(oldestKey);
		}
	}
	shipModelsVersionCache.set(versionId, ships);

	return ships;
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
	const rows = await db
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
		.orderBy(asc(serverConfigEntity.validFromVersion));

	const chronological: EntityRevisionItem[] = rows.map((row, idx) => {
		const data = row.data as Record<string, unknown>;
		const prevData = idx > 0 ? (rows[idx - 1].data as Record<string, unknown>) : null;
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

interface RawCalculatorGunItem extends RawShipItem {
	GameType?: string;
	Params?: Record<string, string>;
}

const NON_STANDARD_GUN_IDS = new Set([207, 227, 229, 914, 1330, 1358, 1360, 1453, 1658]);

const GUN_SIZE_SORT_RANK: Record<string, number> = {
	SMALL: 0,
	MEDIUM: 1,
};

function parseFiniteParam(params: Record<string, string> | undefined, key: string): number {
	const raw = params?.[key];
	if (raw === undefined || raw === null || raw === '') return 0;
	const num = Number(raw);
	return Number.isFinite(num) ? num : 0;
}

function resolveGunProjectiles(params?: Record<string, string>): {
	projectilesPerShot: number;
	projectileNote: string | null;
} {
	const rays = Number(params?.iRaysPerShot ?? 0);
	const sim = Number(params?.iSimultaneousProjectiles ?? 0);
	const baby = Number(params?.iBabyShellCount ?? 0);

	if (Number.isFinite(rays) && rays > 1) {
		return {
			projectilesPerShot: rays,
			projectileNote: `${rays} rays/pellets per shot`,
		};
	}
	if (Number.isFinite(baby) && baby > 0) {
		const main = Number.isFinite(sim) && sim > 0 ? sim : 1;
		return {
			projectilesPerShot: main + baby,
			projectileNote: `${main} + ${baby} submunitions per shot`,
		};
	}
	if (Number.isFinite(sim) && sim > 1) {
		return {
			projectilesPerShot: sim,
			projectileNote: `${sim} projectiles per shot`,
		};
	}
	return { projectilesPerShot: 1, projectileNote: null };
}

export interface DamageCalculatorData {
	guns: CalculatorGun[];
	ammoTypes: CalculatorAmmo[];
}

const DAMAGE_CALCULATOR_CACHE_MAX = 10;
const damageCalculatorVersionCache = new Map<number, DamageCalculatorData>();
const damageCalculatorInFlight = new Map<number, Promise<DamageCalculatorData>>();

export async function getDamageCalculatorDataForVersion(
	versionId: number,
	isLatestVersion = false,
): Promise<DamageCalculatorData> {
	const cached = damageCalculatorVersionCache.get(versionId);
	if (cached) {
		return cached;
	}

	const existingInFlight = damageCalculatorInFlight.get(versionId);
	if (existingInFlight) {
		return existingInFlight;
	}

	const promise = (async (): Promise<DamageCalculatorData> => {
		const versionCondition = isLatestVersion
			? isNull(serverConfigEntity.validToVersion)
			: and(
					lte(serverConfigEntity.validFromVersion, versionId),
					or(
						isNull(serverConfigEntity.validToVersion),
						gte(serverConfigEntity.validToVersion, versionId),
					),
				);

		const t0 = performance.now();
		const [gunRows, skillRows] = await Promise.all([
			db
				.select({
					data: sql<RawCalculatorGunItem>`jsonb_build_object(
						'Id', ${serverConfigEntity.data}->'Id',
						'Name', ${serverConfigEntity.data}->'Name',
						'NameText', ${serverConfigEntity.data}->'NameText',
						'DescriptionText', ${serverConfigEntity.data}->'DescriptionText',
						'Size', ${serverConfigEntity.data}->'Size',
						'GameType', ${serverConfigEntity.data}->'GameType',
						'MaxAmmunition', ${serverConfigEntity.data}->'MaxAmmunition',
						'CooldownTime', ${serverConfigEntity.data}->'CooldownTime',
						'ReloadTime', ${serverConfigEntity.data}->'ReloadTime',
						'Range', ${serverConfigEntity.data}->'Range',
						'DefaultAmmunition', ${serverConfigEntity.data}->'DefaultAmmunition',
						'Params', ${serverConfigEntity.data}->'Params'
					)`,
				})
				.from(serverConfigEntity)
				.where(
					and(
						eq(serverConfigEntity.entityType, 'Item'),
						sql`${serverConfigEntity.data}->>'Type' = 'GUN'`,
						versionCondition,
					),
				),
			db
				.select({ data: serverConfigEntity.data })
				.from(serverConfigEntity)
				.where(
					and(
						eq(serverConfigEntity.entityType, 'SkillConfig'),
						sql`${serverConfigEntity.data}->>'Type' = 'Gun'`,
						versionCondition,
					),
				),
		]);
		const queryMs = Math.round(performance.now() - t0);

		const tTransform = performance.now();
		const guns: CalculatorGun[] = gunRows
			.map((row) => {
				const item = row.data;
				const id = Number(item.Id);
				const name = item.Name ?? `Gun #${id}`;
				const nameEn = item.NameText?.En ?? '';
				const size = item.Size ?? '';
				const directAmountPerProjectile = Number(item.DefaultAmmunition?.DirectHit?.Amount ?? 0);
				const burstAmountPerProjectile = Number(item.DefaultAmmunition?.BurstHit?.Amount ?? 0);
				const { projectilesPerShot, projectileNote } = resolveGunProjectiles(item.Params);

				const isPlayerGun =
					(size === 'SMALL' || size === 'MEDIUM') &&
					Boolean(nameEn) &&
					!NON_STANDARD_GUN_IDS.has(id) &&
					(directAmountPerProjectile > 0 || burstAmountPerProjectile > 0);

				return {
					id,
					name,
					nameEn,
					descriptionEn: item.DescriptionText?.En ?? '',
					size,
					gameType: item.GameType ?? '',
					isPlayerGun,
					clipSize: Number(item.MaxAmmunition ?? 0),
					cooldownTime: Number(item.CooldownTime ?? 0),
					reloadTime: Number(item.ReloadTime ?? 0),
					range: Number(item.Range ?? 0),
					projectilesPerShot,
					projectileNote,
					directType: normalizeDamageType(item.DefaultAmmunition?.DirectHit?.Type),
					directAmountPerProjectile,
					burstType: normalizeDamageType(item.DefaultAmmunition?.BurstHit?.Type),
					burstAmountPerProjectile,
					muzzleSpeed: parseFiniteParam(item.Params, 'fMuzzleSpeed'),
					armingDelay: parseFiniteParam(item.Params, 'fArmingDelay'),
					aoeRadius: parseFiniteParam(item.Params, 'fShellBurstSize'),
					chargeUpTime: parseFiniteParam(item.Params, 'fChargeUpTime'),
					damageFalloffStart: parseFiniteParam(item.Params, 'fDamageFalloffStart'),
					damageFalloff: parseFiniteParam(item.Params, 'fDamageFalloff'),
					damageAcceleration: parseFiniteParam(item.Params, 'fDamageAcceleration'),
					maxDamageModifier: parseFiniteParam(item.Params, 'fMaxDamageModifier'),
				};
			})
			.sort((a, b) => {
				const playerDiff = Number(b.isPlayerGun) - Number(a.isPlayerGun);
				if (playerDiff !== 0) return playerDiff;
				const sizeA = GUN_SIZE_SORT_RANK[a.size] ?? 2;
				const sizeB = GUN_SIZE_SORT_RANK[b.size] ?? 2;
				if (sizeA !== sizeB) return sizeA - sizeB;
				return (a.nameEn || a.name).localeCompare(b.nameEn || b.name);
			});

		const ammoTypes: CalculatorAmmo[] = skillRows
			.map((row) => row.data as RawSkillConfig)
			.filter(
				(s) =>
					Boolean(s.Public) &&
					!s.Name.startsWith('ai') &&
					!s.Name.startsWith('coop'),
			)
			.map((s) => {
				let modifyDamage = 0;
				let modifyPrimaryDamage = 0;
				let modifySecondaryDamage = 0;
				let modifyAmmoCount = 0;
				let modifyRateOfFire = 0;
				let modifyReloadTime = 0;
				let modifyProjectileSpeed = 0;
				let modifyLifetime = 0;
				let modifyArmingTime = 0;
				let modifyAreaOfEffect = 0;
				const extraEffects: Array<{ type: string; strength: number }> = [];

				for (const eff of s.Effects ?? []) {
					if (eff.UnlockLevel !== 0) continue;
					const strength = Number(eff.Strength ?? 0);
					switch (eff.Type) {
						case 'ModifyDamage':
							modifyDamage += strength;
							break;
						case 'ModifyPrimaryDamage':
							modifyPrimaryDamage += strength;
							break;
						case 'ModifySecondaryDamage':
							modifySecondaryDamage += strength;
							break;
						case 'ModifyAmmoCount':
							modifyAmmoCount += strength;
							break;
						case 'ModifyRateOfFire':
							modifyRateOfFire += strength;
							break;
						case 'ModifyReloadTime':
							modifyReloadTime += strength;
							break;
						case 'ModifyProjectileSpeed':
							modifyProjectileSpeed += strength;
							break;
						case 'ModifyLifetime':
							modifyLifetime += strength;
							break;
						case 'ModifyArmingTime':
							modifyArmingTime += strength;
							break;
						case 'ModifyAreaOfEffect':
							modifyAreaOfEffect += strength;
							break;
						default:
							extraEffects.push({ type: eff.Type, strength });
							break;
					}
				}

				return {
					activationId: Number(s.ActivationId),
					name: s.Name,
					nameEn: s.NameText?.En ?? '',
					descriptionEn: s.DescriptionText?.En ?? '',
					modifyDamage,
					modifyPrimaryDamage,
					modifySecondaryDamage,
					modifyAmmoCount,
					modifyRateOfFire,
					modifyReloadTime,
					modifyProjectileSpeed,
					modifyLifetime,
					modifyArmingTime,
					modifyAreaOfEffect,
					extraEffects,
				};
			})
			.sort((a, b) => (a.nameEn || a.name).localeCompare(b.nameEn || b.name));

		const transformMs = Math.round(performance.now() - tTransform);
		console.log(
			`[getDamageCalculatorDataForVersion v${versionId}] query=${queryMs}ms (guns=${gunRows.length}, skills=${skillRows.length}), transform=${transformMs}ms`,
		);

		const result: DamageCalculatorData = { guns, ammoTypes };
		if (damageCalculatorVersionCache.size >= DAMAGE_CALCULATOR_CACHE_MAX) {
			const oldestKey = damageCalculatorVersionCache.keys().next().value;
			if (oldestKey !== undefined) {
				damageCalculatorVersionCache.delete(oldestKey);
			}
		}
		damageCalculatorVersionCache.set(versionId, result);
		return result;
	})().finally(() => {
		damageCalculatorInFlight.delete(versionId);
	});

	damageCalculatorInFlight.set(versionId, promise);
	return promise;
}
