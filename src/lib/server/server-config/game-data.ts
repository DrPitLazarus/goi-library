import { and, desc, eq, gte, isNull, lte, or, sql } from 'drizzle-orm';
import {
	normalizeDamageType,
	type CalculatorAmmo,
	type CalculatorGun,
} from '#lib/damage-calculator.ts';
import { normalizeWorldLocations, type WorldLocationSummary } from '#lib/world-event-resources.ts';
import { db } from '#lib/server/db/client.ts';
import { serverConfigEntity, serverConfigVersion } from '../db/schema.ts';
import { getServerConfigEntities } from './versions.ts';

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
			specialAbilityId: row.data.SpecialAbility != null ? Number(row.data.SpecialAbility.Id) : null,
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
	return rows.map((row) => row.data as RawConfigItem).sort((a, b) => Number(a.Id) - Number(b.Id));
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
	return rows.map((row) => row.data as RawConfigItem).sort((a, b) => Number(a.Id) - Number(b.Id));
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

export async function getWorldLocationsForVersion(
	versionId: number,
): Promise<WorldLocationSummary[]> {
	const rows = await getServerConfigEntities<Record<string, unknown>>('WorldLocation', versionId);
	return normalizeWorldLocations(rows.map((row) => row.data));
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

export interface RawWorldItem {
	Id?: number;
	Name?: string;
	Type?: string | number;
	Amount?: number;
	Cost?: number;
	Duration?: number;
}

export async function getLatestWorldItems(): Promise<Map<number, RawWorldItem>> {
	const result = new Map<number, RawWorldItem>();
	const [latest] = await db
		.select({ id: serverConfigVersion.id })
		.from(serverConfigVersion)
		.orderBy(desc(serverConfigVersion.id))
		.limit(1);

	if (!latest) return result;
	const rows = await getServerConfigEntities<RawWorldItem>('WorldItem', latest.id);
	for (const row of rows) {
		const id = Number(row.data.Id);
		if (Number.isInteger(id)) {
			result.set(id, row.data);
		}
	}
	return result;
}

interface RawCalculatorGunItem extends RawConfigItem {
	Size?: string;
	MaxAmmunition?: number;
	CooldownTime?: number;
	ReloadTime?: number;
	Range?: number;
	GameType?: string;
	DefaultAmmunition?: {
		DirectHit?: { Type?: string; Amount?: number };
		BurstHit?: { Type?: string; Amount?: number };
	};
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
			.filter((s) => Boolean(s.Public) && !s.Name.startsWith('ai') && !s.Name.startsWith('coop'))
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
