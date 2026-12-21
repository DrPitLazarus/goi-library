import { and, asc, eq, gte, inArray, isNull, lte, or, sql } from 'drizzle-orm';
import { db } from '#lib/server/db/client.ts';
import { serverConfigEntity } from '../db/schema.ts';
import type { RawConfigItem } from './game-data.ts';
import { stripEntityPrefix } from './normalize.ts';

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
	positionY: number;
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

export interface ShipModelDefaultGunLoadout {
	key: string;
	gameType: string;
	loadoutIndex: number;
	guns: Record<string, number>;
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
	extentsY: number;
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
	defaultGunLoadouts: ShipModelDefaultGunLoadout[];
	guns: ShipModelGunView[];
	parts: ShipModelPartView[];
}

function isPlayerShipName(name: string): boolean {
	return name.startsWith('small_') || name.startsWith('med_');
}

function normalizeYawDegrees(raw: number): number {
	if (!Number.isFinite(raw)) return 0;
	let deg = ((((raw + 180) % 360) + 360) % 360) - 180;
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
		const extY = Number(base.InertialBoundsExtents?.Y ?? 0);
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
			totalTorque > 0 && momentOfInertia > 0 ? (totalTorque / momentOfInertia) * RAD_TO_DEG : 0;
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
				positionY: Number(slot.Position?.Y ?? 0),
				positionZ: Number(slot.Position?.Z ?? 0),
				damageResistance: Number(slot.DamageResistance ?? 0),
			}))
			.sort((a, b) => compareShipGunSlots(a.slot, a.size, b.slot, b.size, slots));

		const gunSlotNameSet = new Set(gunSlots.map((gs) => gs.slot));
		const rawDefaultGuns = Array.isArray(ship.DefaultGuns) ? ship.DefaultGuns : [];
		const loadoutMap = new Map<string, ShipModelDefaultGunLoadout>();
		for (const g of rawDefaultGuns) {
			const slotName = g.Slot ?? '';
			const gunId = Number(g.Gun?.Id ?? 0);
			if (!slotName || !gunSlotNameSet.has(slotName) || gunId <= 0) continue;
			const gameType = g.GameType || 'Default';
			const loadoutIndex = Number(g.LoadoutIndex ?? 0);
			const key = `${gameType}:${loadoutIndex}`;
			let entry = loadoutMap.get(key);
			if (!entry) {
				entry = { key, gameType, loadoutIndex, guns: {} };
				loadoutMap.set(key, entry);
			}
			entry.guns[slotName] = gunId;
		}
		const gameTypeRank = (gt: string) => (gt === 'Skirmish' ? 0 : gt === 'Coop' ? 1 : 2);
		const defaultGunLoadouts = Array.from(loadoutMap.values())
			.filter((entry) => Object.keys(entry.guns).length > 0)
			.sort((a, b) => {
				const rankDiff = gameTypeRank(a.gameType) - gameTypeRank(b.gameType);
				if (rankDiff !== 0) return rankDiff;
				const gtCmp = a.gameType.localeCompare(b.gameType);
				if (gtCmp !== 0) return gtCmp;
				return a.loadoutIndex - b.loadoutIndex;
			});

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
			extentsY: extY,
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
			defaultGunLoadouts,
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
