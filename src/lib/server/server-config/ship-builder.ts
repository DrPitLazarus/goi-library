import { and, eq, gte, inArray, isNull, lte, or, sql } from 'drizzle-orm';
import { normalizeDamageType } from '#lib/damage-calculator.ts';
import {
	DEFAULT_CLASS_SKILL_SLOTS,
	sortSkillSlots,
	type AvatarClass,
	type ShipBuilderGun,
	type ShipBuilderSkill,
} from '#lib/ship-builder.ts';
import { db } from '#lib/server/db/client.ts';
import { serverConfigEntity } from '../db/schema.ts';
import type { RawConfigItem, RawSkillConfig } from './game-data.ts';
import { getShipModelsForVersion, type ShipModelView } from './ship-models.ts';

const STANDARD_PLAYER_SHIP_IDS = new Set([11, 12, 13, 14, 15, 16, 19, 64, 67, 70, 82, 97]);
const NON_STANDARD_GUN_IDS = new Set([207, 227, 229, 914, 1330, 1358, 1360, 1453, 1658]);

const SKILL_TYPES = [
	'Helm',
	'Gun',
	'Repair',
	'SpecialPilot',
	'SpecialGunner',
	'SpecialEngineer',
] as const;
const SKILL_TYPE_SET = new Set<string>(SKILL_TYPES);

export interface ShipBuilderData {
	ships: ShipModelView[];
	guns: ShipBuilderGun[];
	classSkillSlots: Record<AvatarClass, string[]>;
	skillsByType: Record<string, ShipBuilderSkill[]>;
}

interface RawBuilderGunItem extends RawConfigItem {
	Size?: string;
	GameType?: string;
	Range?: number;
	MinYawDegrees?: number;
	MaxYawDegrees?: number;
	MinPitchDegrees?: number;
	MaxPitchDegrees?: number;
	MaxHealth?: number;
	MaxAmmunition?: number;
	CooldownTime?: number;
	ReloadTime?: number;
	DefaultAmmunition?: {
		DirectHit?: { Type?: string; Amount?: number };
		BurstHit?: { Type?: string; Amount?: number };
	};
}

interface RawAvatarClassWithSlots {
	Class?: string;
	SkillSlots?: string[];
}

const SHIP_BUILDER_CACHE_MAX = 10;
const shipBuilderVersionCache = new Map<number, ShipBuilderData>();
const shipBuilderInFlight = new Map<number, Promise<ShipBuilderData>>();

export async function getShipBuilderDataForVersion(
	versionId: number,
	isLatestVersion = false,
): Promise<ShipBuilderData> {
	const cached = shipBuilderVersionCache.get(versionId);
	if (cached) {
		return cached;
	}

	const existingInFlight = shipBuilderInFlight.get(versionId);
	if (existingInFlight) {
		return existingInFlight;
	}

	const promise = (async (): Promise<ShipBuilderData> => {
		const versionCondition = isLatestVersion
			? isNull(serverConfigEntity.validToVersion)
			: and(
					lte(serverConfigEntity.validFromVersion, versionId),
					or(
						isNull(serverConfigEntity.validToVersion),
						gte(serverConfigEntity.validToVersion, versionId),
					),
				);

		const [allShips, gunRows, classRows, skillRows] = await Promise.all([
			getShipModelsForVersion(versionId, isLatestVersion),
			db
				.select({
					data: sql<RawBuilderGunItem>`jsonb_build_object(
						'Id', ${serverConfigEntity.data}->'Id',
						'Name', ${serverConfigEntity.data}->'Name',
						'NameText', ${serverConfigEntity.data}->'NameText',
						'Size', ${serverConfigEntity.data}->'Size',
						'GameType', ${serverConfigEntity.data}->'GameType',
						'Range', ${serverConfigEntity.data}->'Range',
						'MinYawDegrees', ${serverConfigEntity.data}->'MinYawDegrees',
						'MaxYawDegrees', ${serverConfigEntity.data}->'MaxYawDegrees',
						'MinPitchDegrees', ${serverConfigEntity.data}->'MinPitchDegrees',
						'MaxPitchDegrees', ${serverConfigEntity.data}->'MaxPitchDegrees',
						'MaxHealth', ${serverConfigEntity.data}->'MaxHealth',
						'MaxAmmunition', ${serverConfigEntity.data}->'MaxAmmunition',
						'CooldownTime', ${serverConfigEntity.data}->'CooldownTime',
						'ReloadTime', ${serverConfigEntity.data}->'ReloadTime',
						'DefaultAmmunition', ${serverConfigEntity.data}->'DefaultAmmunition'
					)`,
				})
				.from(serverConfigEntity)
				.where(
					and(
						eq(serverConfigEntity.entityType, 'Item'),
						sql`${serverConfigEntity.data}->>'Type' = 'GUN'`,
						sql`${serverConfigEntity.data}->>'Size' IN ('SMALL', 'MEDIUM')`,
						versionCondition,
					),
				),
			db
				.select({
					entityKey: serverConfigEntity.entityKey,
					data: sql<RawAvatarClassWithSlots>`jsonb_build_object(
						'Class', ${serverConfigEntity.data}->'Class',
						'SkillSlots', ${serverConfigEntity.data}->'SkillSlots'
					)`,
				})
				.from(serverConfigEntity)
				.where(
					and(
						eq(serverConfigEntity.entityType, 'AvatarClassSetting'),
						inArray(serverConfigEntity.entityKey, ['Pilot', 'Engineer', 'Gunner']),
						versionCondition,
					),
				),
			db
				.select({
					data: sql<
						Pick<
							RawSkillConfig,
							'ActivationId' | 'Name' | 'NameText' | 'Type' | 'Public' | 'CoopOnly'
						>
					>`jsonb_build_object(
						'ActivationId', ${serverConfigEntity.data}->'ActivationId',
						'Name', ${serverConfigEntity.data}->'Name',
						'NameText', ${serverConfigEntity.data}->'NameText',
						'Type', ${serverConfigEntity.data}->'Type',
						'Public', ${serverConfigEntity.data}->'Public',
						'CoopOnly', ${serverConfigEntity.data}->'CoopOnly'
					)`,
				})
				.from(serverConfigEntity)
				.where(and(eq(serverConfigEntity.entityType, 'SkillConfig'), versionCondition)),
		]);

		const ships: ShipModelView[] = allShips
			.filter(
				(ship) =>
					ship.isPlayerShip && ship.nameEn.length > 0 && STANDARD_PLAYER_SHIP_IDS.has(ship.id),
			)
			.sort((a, b) => {
				const nameCmp = a.nameEn.localeCompare(b.nameEn);
				if (nameCmp !== 0) return nameCmp;
				return a.id - b.id;
			});

		const guns: ShipBuilderGun[] = gunRows
			.map((row) => row.data)
			.filter((item) => {
				const id = Number(item.Id);
				const nameEn = item.NameText?.En ?? '';
				return Boolean(nameEn) && !NON_STANDARD_GUN_IDS.has(id);
			})
			.map((item) => ({
				id: Number(item.Id),
				name: item.Name ?? `Gun #${item.Id}`,
				nameEn: item.NameText?.En ?? item.Name ?? `Gun #${item.Id}`,
				size: item.Size ?? '',
				range: Number(item.Range ?? 0),
				minYaw: Number(item.MinYawDegrees ?? 0),
				maxYaw: Number(item.MaxYawDegrees ?? 0),
				minPitch: Number(item.MinPitchDegrees ?? 0),
				maxPitch: Number(item.MaxPitchDegrees ?? 0),
				maxHealth: Number(item.MaxHealth ?? 0),
				clipSize: Number(item.MaxAmmunition ?? 0),
				cooldownTime: Number(item.CooldownTime ?? 0),
				reloadTime: Number(item.ReloadTime ?? 0),
				directType: normalizeDamageType(item.DefaultAmmunition?.DirectHit?.Type) ?? '',
				directAmount: Number(item.DefaultAmmunition?.DirectHit?.Amount ?? 0),
				burstType: normalizeDamageType(item.DefaultAmmunition?.BurstHit?.Type) ?? '',
				burstAmount: Number(item.DefaultAmmunition?.BurstHit?.Amount ?? 0),
				coopOnly: item.GameType === 'Coop',
			}))
			.sort((a, b) => {
				if (a.size !== b.size) return a.size.localeCompare(b.size);
				return a.nameEn.localeCompare(b.nameEn);
			});

		const classSkillSlots: Record<AvatarClass, string[]> = {
			Pilot: [...DEFAULT_CLASS_SKILL_SLOTS.Pilot],
			Engineer: [...DEFAULT_CLASS_SKILL_SLOTS.Engineer],
			Gunner: [...DEFAULT_CLASS_SKILL_SLOTS.Gunner],
		};

		for (const row of classRows) {
			const cls = row.data.Class ?? row.entityKey;
			if (
				(cls === 'Pilot' || cls === 'Engineer' || cls === 'Gunner') &&
				Array.isArray(row.data.SkillSlots) &&
				row.data.SkillSlots.length > 0
			) {
				classSkillSlots[cls] = sortSkillSlots(
					row.data.SkillSlots.filter((s): s is string => typeof s === 'string'),
				);
			}
		}

		const skillsByType: Record<string, ShipBuilderSkill[]> = {};
		for (const type of SKILL_TYPES) {
			skillsByType[type] = [];
		}

		for (const row of skillRows) {
			const s = row.data;
			if (!s.Public || !s.Name || s.Name.startsWith('ai') || s.Name.startsWith('coop')) continue;
			if (!SKILL_TYPE_SET.has(s.Type)) continue;
			skillsByType[s.Type].push({
				id: Number(s.ActivationId),
				name: s.Name,
				nameEn: s.NameText?.En || s.Name,
				type: s.Type,
				coopOnly: Boolean(s.CoopOnly),
			});
		}

		for (const list of Object.values(skillsByType)) {
			list.sort((a, b) => a.nameEn.localeCompare(b.nameEn));
		}

		const result: ShipBuilderData = {
			ships,
			guns,
			classSkillSlots,
			skillsByType,
		};

		if (shipBuilderVersionCache.size >= SHIP_BUILDER_CACHE_MAX) {
			const oldestKey = shipBuilderVersionCache.keys().next().value;
			if (oldestKey !== undefined) {
				shipBuilderVersionCache.delete(oldestKey);
			}
		}
		shipBuilderVersionCache.set(versionId, result);
		return result;
	})().finally(() => {
		shipBuilderInFlight.delete(versionId);
	});

	shipBuilderInFlight.set(versionId, promise);
	return promise;
}
