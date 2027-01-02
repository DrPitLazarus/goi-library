import { A as sql, c as gte, f as isNull, g as or, i as and, m as lte, n as asc, o as eq, r as desc, s as gt, t as db, u as inArray } from "./client.js";
import { A as serverConfigChange, M as serverConfigVersion, j as serverConfigEntity } from "./game-data.js";
import { createHash } from "node:crypto";
import { l as normalizeDamageType } from "./damage-calculator.js";
import { g as sortSkillSlots, t as DEFAULT_CLASS_SKILL_SLOTS } from "./ship-builder.js";
var IGNORED_ENTITY_TYPES = /* @__PURE__ */ new Set(["BadWord"]);
var ENTITY_KEY_FIELDS = {
	FloatConstant: "Key",
	SystemConfiguration: "Key",
	SkillConfig: "ActivationId",
	AvatarClassSetting: "Class",
	ClanLevel: "Level"
};
var REQUIRED_ENTITY_TYPES = [
	"FloatConstant",
	"SystemConfiguration",
	"Text",
	"SkillConfig",
	"Region",
	"MapGroup",
	"Item",
	"ShipModel",
	"Quest",
	"AvatarClassSetting",
	"Reward",
	"SkillEffectDescriptor",
	"FactionBase",
	"WorldLocation",
	"DifficultyLevel",
	"ClanLevel",
	"WorldItem"
];
var ConfigValidationError = class extends Error {
	constructor(message) {
		super(message);
		this.name = "ConfigValidationError";
	}
};
function stripEntityPrefix(rawType) {
	return rawType.startsWith("Muse.Goi2.Entity.") ? rawType.slice(17) : rawType;
}
function getEntityKeyField(entityType) {
	return ENTITY_KEY_FIELDS[entityType] ?? "Id";
}
var CANONICAL_FLOAT_PRECISION = 12;
function normalizeCanonicalNumber(value) {
	if (!Number.isFinite(value)) return value;
	if (value === 0) return 0;
	if (Number.isInteger(value)) return value;
	return Number(value.toPrecision(CANONICAL_FLOAT_PRECISION));
}
function canonicalStringify(value) {
	if (typeof value === "number") return JSON.stringify(normalizeCanonicalNumber(value));
	if (value === null || typeof value !== "object") return JSON.stringify(value);
	if (Array.isArray(value)) return `[${value.map((item) => item === void 0 ? "null" : canonicalStringify(item)).join(",")}]`;
	const record = value;
	const keys = Object.keys(record).sort();
	const parts = [];
	for (const key of keys) {
		const propVal = record[key];
		if (propVal === void 0) continue;
		parts.push(`${JSON.stringify(key)}:${canonicalStringify(propVal)}`);
	}
	return `{${parts.join(",")}}`;
}
function sha256Hex(input) {
	return createHash("sha256").update(input).digest("hex");
}
function normalizeConfigPayload(rawData) {
	if (!rawData || typeof rawData !== "object" || Array.isArray(rawData)) throw new ConfigValidationError("Config payload must be a JSON object.");
	const inputRecord = rawData;
	const byType = /* @__PURE__ */ new Map();
	for (const [rawKey, rawValue] of Object.entries(inputRecord)) {
		const entityType = stripEntityPrefix(rawKey);
		if (IGNORED_ENTITY_TYPES.has(entityType)) continue;
		if (!Array.isArray(rawValue)) throw new ConfigValidationError(`Expected array for entity type "${entityType}".`);
		if (byType.has(entityType)) throw new ConfigValidationError(`Duplicate entity type "${entityType}" in payload.`);
		byType.set(entityType, rawValue);
	}
	for (const requiredType of REQUIRED_ENTITY_TYPES) {
		const list = byType.get(requiredType);
		if (!list || list.length === 0) throw new ConfigValidationError(`Missing or empty required entity type "${requiredType}".`);
	}
	const entities = [];
	const entityCounts = {};
	const hashLines = [];
	const sortedTypes = Array.from(byType.keys()).sort();
	for (const entityType of sortedTypes) {
		const items = byType.get(entityType);
		const keyField = getEntityKeyField(entityType);
		const seenKeys = /* @__PURE__ */ new Set();
		entityCounts[entityType] = items.length;
		for (let i = 0; i < items.length; i++) {
			const item = items[i];
			if (!item || typeof item !== "object" || Array.isArray(item)) throw new ConfigValidationError(`Entity "${entityType}[${i}]" must be a JSON object.`);
			const record = item;
			const rawKeyVal = record[keyField];
			if (rawKeyVal === void 0 || rawKeyVal === null || rawKeyVal === "") throw new ConfigValidationError(`Entity "${entityType}[${i}]" is missing key field "${keyField}".`);
			const entityKey = String(rawKeyVal);
			if (seenKeys.has(entityKey)) throw new ConfigValidationError(`Duplicate key "${entityKey}" (${keyField}) in "${entityType}".`);
			seenKeys.add(entityKey);
			const dataHash = sha256Hex(canonicalStringify(record));
			entities.push({
				entityType,
				entityKey,
				data: record,
				dataHash
			});
			hashLines.push(`${entityType}\0${entityKey}\0${dataHash}`);
		}
	}
	hashLines.sort();
	return {
		entities,
		entityCounts,
		contentHash: sha256Hex(hashLines.join("\n"))
	};
}
// src/lib/server/server-config/diff.ts
function isPlainObject(val) {
	return val !== null && typeof val === "object" && !Array.isArray(val);
}
var ARRAY_KEY_CANDIDATES = [
	"Id",
	"Key",
	"Slot",
	"Level",
	"Class"
];
function detectArrayKeyField(arrA, arrB) {
	if (arrA.length === 0 && arrB.length === 0) return null;
	const checkAll = (arr, field) => {
		const seen = /* @__PURE__ */ new Set();
		for (const item of arr) {
			if (!isPlainObject(item)) return false;
			const val = item[field];
			if (val === void 0 || val === null || val === "" || typeof val === "object") return false;
			const key = String(val);
			if (seen.has(key)) return false;
			seen.add(key);
		}
		return true;
	};
	for (const candidate of ARRAY_KEY_CANDIDATES) if (checkAll(arrA, candidate) && checkAll(arrB, candidate)) return candidate;
	return null;
}
function deepEqual(a, b) {
	if (Object.is(a, b)) return true;
	if (typeof a === "number" && typeof b === "number") return Object.is(normalizeCanonicalNumber(a), normalizeCanonicalNumber(b));
	if (a === null || b === null || typeof a !== "object" || typeof b !== "object") return false;
	if (Array.isArray(a) || Array.isArray(b)) {
		if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
		for (let i = 0; i < a.length; i++) if (!deepEqual(a[i] === void 0 ? null : a[i], b[i] === void 0 ? null : b[i])) return false;
		return true;
	}
	const recA = a;
	const recB = b;
	const keysA = Object.keys(recA).filter((k) => recA[k] !== void 0);
	const keysB = Object.keys(recB).filter((k) => recB[k] !== void 0);
	if (keysA.length !== keysB.length) return false;
	for (const k of keysA) {
		if (!Object.prototype.hasOwnProperty.call(recB, k) || recB[k] === void 0) return false;
		if (!deepEqual(recA[k], recB[k])) return false;
	}
	return true;
}
function extractDisplayName(obj) {
	if (!obj) return null;
	const nameText = obj.NameText;
	if (nameText && typeof nameText.En === "string" && nameText.En.length > 0) return nameText.En;
	if (typeof obj.Name === "string" && obj.Name.length > 0) return obj.Name;
	return null;
}
function computeFieldDiffs(oldObj, newObj, prefix = "", maxDepth = 8, depth = 0) {
	if (deepEqual(oldObj, newObj)) return [];
	if (depth < maxDepth && isPlainObject(oldObj) && isPlainObject(newObj)) {
		const keys = Array.from(/* @__PURE__ */ new Set([...Object.keys(oldObj), ...Object.keys(newObj)])).sort();
		const diffs = [];
		for (const key of keys) {
			const nextPath = prefix ? `${prefix}.${key}` : key;
			diffs.push(...computeFieldDiffs(oldObj[key], newObj[key], nextPath, maxDepth, depth + 1));
		}
		return diffs;
	}
	if (depth < maxDepth && Array.isArray(oldObj) && Array.isArray(newObj)) {
		const keyField = detectArrayKeyField(oldObj, newObj);
		const diffs = [];
		if (keyField) {
			const oldMap = /* @__PURE__ */ new Map();
			const newMap = /* @__PURE__ */ new Map();
			for (const item of oldObj) {
				const rec = item;
				oldMap.set(String(rec[keyField]), rec);
			}
			for (const item of newObj) {
				const rec = item;
				newMap.set(String(rec[keyField]), rec);
			}
			const allKeys = [...oldMap.keys()];
			for (const k of newMap.keys()) if (!oldMap.has(k)) allKeys.push(k);
			for (const key of allKeys) {
				const segment = `${prefix}[${keyField}=${key}]`;
				const oldItem = oldMap.get(key);
				const newItem = newMap.get(key);
				if (oldItem === void 0) diffs.push({
					path: segment,
					oldValue: void 0,
					newValue: newItem
				});
				else if (newItem === void 0) diffs.push({
					path: segment,
					oldValue: oldItem,
					newValue: void 0
				});
				else diffs.push(...computeFieldDiffs(oldItem, newItem, segment, maxDepth, depth + 1));
			}
			return diffs;
		}
		const maxLen = Math.max(oldObj.length, newObj.length);
		for (let i = 0; i < maxLen; i++) {
			const segment = `${prefix}[${i}]`;
			if (i >= oldObj.length) diffs.push({
				path: segment,
				oldValue: void 0,
				newValue: newObj[i]
			});
			else if (i >= newObj.length) diffs.push({
				path: segment,
				oldValue: oldObj[i],
				newValue: void 0
			});
			else diffs.push(...computeFieldDiffs(oldObj[i], newObj[i], segment, maxDepth, depth + 1));
		}
		return diffs;
	}
	return [{
		path: prefix || "(value)",
		oldValue: oldObj,
		newValue: newObj
	}];
}
// src/lib/server/server-config/ingest.ts
var BATCH_SIZE = 500;
var INGEST_ADVISORY_LOCK_ID = 739182465;
async function checkServerConfigHash(rawHash) {
	const normalizedHash = rawHash.toLowerCase();
	const [latest] = await db.select({
		id: serverConfigVersion.id,
		rawHashes: serverConfigVersion.rawHashes
	}).from(serverConfigVersion).orderBy(desc(serverConfigVersion.id)).limit(1);
	if (latest && latest.rawHashes.includes(normalizedHash)) {
		await db.update(serverConfigVersion).set({ lastSeenAt: /* @__PURE__ */ new Date() }).where(sql`${serverConfigVersion.id} = ${latest.id}`);
		return {
			uploadNeeded: false,
			versionId: latest.id
		};
	}
	return {
		uploadNeeded: true,
		latestVersionId: latest?.id ?? null
	};
}
async function ingestServerConfig(opts) {
	const normalized = normalizeConfigPayload(opts.rawData);
	const normalizedRawHash = opts.rawHash ? opts.rawHash.toLowerCase() : null;
	const targetDate = opts.seenAt ?? /* @__PURE__ */ new Date();
	return await db.transaction(async (tx) => {
		await tx.execute(sql`SELECT pg_advisory_xact_lock(${INGEST_ADVISORY_LOCK_ID})`);
		const [latest] = await tx.select().from(serverConfigVersion).orderBy(desc(serverConfigVersion.id)).limit(1);
		if (latest && latest.contentHash === normalized.contentHash) {
			const updatedHashes = normalizedRawHash && !latest.rawHashes.includes(normalizedRawHash) ? [...latest.rawHashes, normalizedRawHash] : latest.rawHashes;
			const nextLastSeenAt = targetDate.getTime() > latest.lastSeenAt.getTime() ? targetDate : latest.lastSeenAt;
			await tx.update(serverConfigVersion).set({
				rawHashes: updatedHashes,
				lastSeenAt: nextLastSeenAt
			}).where(sql`${serverConfigVersion.id} = ${latest.id}`);
			return {
				status: "unchanged",
				versionId: latest.id,
				entityCounts: normalized.entityCounts
			};
		}
		const activeRows = await tx.select({
			id: serverConfigEntity.id,
			entityType: serverConfigEntity.entityType,
			entityKey: serverConfigEntity.entityKey,
			dataHash: serverConfigEntity.dataHash
		}).from(serverConfigEntity).where(isNull(serverConfigEntity.validToVersion));
		const activeMap = /* @__PURE__ */ new Map();
		for (const row of activeRows) activeMap.set(`${row.entityType}\0${row.entityKey}`, row);
		const changeSummary = {};
		const ensureSummary = (entityType) => {
			if (!changeSummary[entityType]) changeSummary[entityType] = {
				added: 0,
				modified: 0,
				removed: 0
			};
			return changeSummary[entityType];
		};
		const toInsertEntities = [];
		const addedKeys = /* @__PURE__ */ new Set();
		const modifiedOldByComposite = /* @__PURE__ */ new Map();
		const toCloseEntityIds = [];
		const removedEntities = [];
		const modifiedCandidates = [];
		for (const entity of normalized.entities) {
			const composite = `${entity.entityType}\0${entity.entityKey}`;
			const existing = activeMap.get(composite);
			if (!existing) {
				toInsertEntities.push(entity);
				addedKeys.add(composite);
				ensureSummary(entity.entityType).added++;
			} else {
				activeMap.delete(composite);
				if (existing.dataHash !== entity.dataHash) modifiedCandidates.push({
					composite,
					existing,
					entity
				});
			}
		}
		const staleHashUpdates = [];
		if (modifiedCandidates.length > 0) {
			const candidateIds = modifiedCandidates.map((c) => c.existing.id);
			const existingDataById = /* @__PURE__ */ new Map();
			for (let i = 0; i < candidateIds.length; i += BATCH_SIZE) {
				const batch = candidateIds.slice(i, i + BATCH_SIZE);
				const rows = await tx.select({
					id: serverConfigEntity.id,
					data: serverConfigEntity.data
				}).from(serverConfigEntity).where(inArray(serverConfigEntity.id, batch));
				for (const row of rows) existingDataById.set(row.id, row.data);
			}
			for (const { composite, existing, entity } of modifiedCandidates) {
				const existingData = existingDataById.get(existing.id);
				const recomputedHash = existingData !== void 0 ? sha256Hex(canonicalStringify(existingData)) : existing.dataHash;
				if (recomputedHash !== existing.dataHash) staleHashUpdates.push({
					id: existing.id,
					dataHash: recomputedHash
				});
				if (recomputedHash !== entity.dataHash) {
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
				entityKey: leftover.entityKey
			});
			ensureSummary(leftover.entityType).removed++;
		}
		for (const item of staleHashUpdates) await tx.update(serverConfigEntity).set({ dataHash: item.dataHash }).where(eq(serverConfigEntity.id, item.id));
		if (latest && addedKeys.size === 0 && modifiedOldByComposite.size === 0 && removedEntities.length === 0) {
			const updatedHashes = normalizedRawHash && !latest.rawHashes.includes(normalizedRawHash) ? [...latest.rawHashes, normalizedRawHash] : latest.rawHashes;
			const nextLastSeenAt = targetDate.getTime() > latest.lastSeenAt.getTime() ? targetDate : latest.lastSeenAt;
			await tx.update(serverConfigVersion).set({
				contentHash: normalized.contentHash,
				rawHashes: updatedHashes,
				lastSeenAt: nextLastSeenAt
			}).where(eq(serverConfigVersion.id, latest.id));
			return {
				status: "unchanged",
				versionId: latest.id,
				entityCounts: normalized.entityCounts
			};
		}
		const [insertedVersion] = await tx.insert(serverConfigVersion).values({
			contentHash: normalized.contentHash,
			rawHashes: normalizedRawHash ? [normalizedRawHash] : [],
			dataSetId: opts.dataSetId ?? null,
			label: opts.label ?? null,
			firstSeenAt: targetDate,
			lastSeenAt: targetDate,
			submitterId: opts.submitterId ?? null,
			entityCounts: normalized.entityCounts,
			changeSummary
		}).returning({ id: serverConfigVersion.id });
		const newVersionId = insertedVersion.id;
		if (toCloseEntityIds.length > 0) {
			const closedAtVersion = latest ? latest.id : newVersionId - 1;
			for (let i = 0; i < toCloseEntityIds.length; i += BATCH_SIZE) {
				const batch = toCloseEntityIds.slice(i, i + BATCH_SIZE);
				await tx.update(serverConfigEntity).set({ validToVersion: closedAtVersion }).where(inArray(serverConfigEntity.id, batch));
			}
		}
		const insertedEntityIds = /* @__PURE__ */ new Map();
		for (let i = 0; i < toInsertEntities.length; i += BATCH_SIZE) {
			const batch = toInsertEntities.slice(i, i + BATCH_SIZE);
			const rows = await tx.insert(serverConfigEntity).values(batch.map((entity) => ({
				entityType: entity.entityType,
				entityKey: entity.entityKey,
				data: entity.data,
				dataHash: entity.dataHash,
				validFromVersion: newVersionId,
				validToVersion: null
			}))).returning({
				id: serverConfigEntity.id,
				entityType: serverConfigEntity.entityType,
				entityKey: serverConfigEntity.entityKey
			});
			for (const row of rows) insertedEntityIds.set(`${row.entityType}\0${row.entityKey}`, row.id);
		}
		const changeRows = [];
		for (const composite of addedKeys) {
			const sep = composite.indexOf("\0");
			const entityType = composite.slice(0, sep);
			const entityKey = composite.slice(sep + 1);
			changeRows.push({
				versionId: newVersionId,
				entityType,
				entityKey,
				changeType: "added",
				oldEntityId: null,
				newEntityId: insertedEntityIds.get(composite) ?? null
			});
		}
		for (const [composite, oldEntityId] of modifiedOldByComposite) {
			const sep = composite.indexOf("\0");
			const entityType = composite.slice(0, sep);
			const entityKey = composite.slice(sep + 1);
			changeRows.push({
				versionId: newVersionId,
				entityType,
				entityKey,
				changeType: "modified",
				oldEntityId,
				newEntityId: insertedEntityIds.get(composite) ?? null
			});
		}
		for (const removed of removedEntities) changeRows.push({
			versionId: newVersionId,
			entityType: removed.entityType,
			entityKey: removed.entityKey,
			changeType: "removed",
			oldEntityId: removed.id,
			newEntityId: null
		});
		for (let i = 0; i < changeRows.length; i += BATCH_SIZE) {
			const batch = changeRows.slice(i, i + BATCH_SIZE);
			await tx.insert(serverConfigChange).values(batch);
		}
		return {
			status: "created",
			versionId: newVersionId,
			changeSummary,
			entityCounts: normalized.entityCounts
		};
	});
}
// src/lib/server/server-config/ship-models.ts
function isPlayerShipName(name) {
	return name.startsWith("small_") || name.startsWith("med_");
}
function normalizeYawDegrees(raw) {
	if (!Number.isFinite(raw)) return 0;
	let deg = ((raw + 180) % 360 + 360) % 360 - 180;
	if (deg === -180) deg = 180;
	return Object.is(deg, -0) ? 0 : deg;
}
var GUN_SLOT_SIZE_RANK = {
	SMALL: 0,
	MEDIUM: 1,
	LARGE: 2,
	AI_TINY: 3,
	AI_SMALL: 4,
	AI_MEDIUM: 5,
	AI_LARGE: 6
};
function compareShipGunSlots(aSlotName, aSize, bSlotName, bSize, slots) {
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
var SHIP_REBUILD_FLOAT_KEYS = [
	"RebuildBaseHits",
	"RebuildHitsHealthMultiplier",
	"HullArmorRebuildMultiplier"
];
var SHIP_MODELS_CACHE_MAX = 10;
var shipModelsVersionCache = /* @__PURE__ */ new Map();
async function getShipModelsForVersion(versionId, isLatestVersion = false) {
	const cached = shipModelsVersionCache.get(versionId);
	if (cached) return cached;
	const versionCondition = isLatestVersion ? isNull(serverConfigEntity.validToVersion) : and(lte(serverConfigEntity.validFromVersion, versionId), or(isNull(serverConfigEntity.validToVersion), gte(serverConfigEntity.validToVersion, versionId)));
	const t0 = performance.now();
	const [shipRows, floatRows] = await Promise.all([db.select({ data: serverConfigEntity.data }).from(serverConfigEntity).where(and(eq(serverConfigEntity.entityType, "ShipModel"), versionCondition)).orderBy(asc(serverConfigEntity.entityKey)), db.select({
		entityKey: serverConfigEntity.entityKey,
		value: sql`COALESCE((${serverConfigEntity.data}->>'Value')::double precision, 0)`
	}).from(serverConfigEntity).where(and(eq(serverConfigEntity.entityType, "FloatConstant"), inArray(serverConfigEntity.entityKey, [...SHIP_REBUILD_FLOAT_KEYS]), versionCondition))]);
	const shipsAndFloatsMs = Math.round(performance.now() - t0);
	const parsedShipModels = shipRows.map((row) => row.data);
	const referencedItemKeysSet = /* @__PURE__ */ new Set();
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
	const itemRows = referencedItemKeys.length > 0 ? await db.select({ data: serverConfigEntity.data }).from(serverConfigEntity).where(and(eq(serverConfigEntity.entityType, "Item"), inArray(serverConfigEntity.entityKey, referencedItemKeys), versionCondition)) : [];
	const itemsMs = Math.round(performance.now() - tItems);
	const tTransform = performance.now();
	const engineItemsById = /* @__PURE__ */ new Map();
	const gunItemsById = /* @__PURE__ */ new Map();
	for (const row of itemRows) {
		const item = row.data;
		if (item.Type === "ENGINE") engineItemsById.set(String(item.Id), item);
		else if (item.Type === "GUN") gunItemsById.set(String(item.Id), item);
	}
	const fcMap = /* @__PURE__ */ new Map();
	for (const fc of floatRows) fcMap.set(fc.entityKey, Number(fc.value));
	const rebuildBaseHits = fcMap.get("RebuildBaseHits") ?? 3;
	const rebuildHitsHealthMultiplier = fcMap.get("RebuildHitsHealthMultiplier") ?? .017;
	const hullArmorRebuildMultiplier = fcMap.get("HullArmorRebuildMultiplier") ?? 3;
	const RAD_TO_DEG = 57.29578;
	const ships = parsedShipModels.map((ship) => {
		const base = ship.BaseSetting ?? {};
		const slots = ship.Slots ?? {};
		const rawEngines = Array.isArray(ship.DefaultEngines) ? ship.DefaultEngines : [];
		const skirmishEngines = rawEngines.filter((e) => e.GameType === "Skirmish");
		const selectedRawEngines = [];
		if (skirmishEngines.length > 0) selectedRawEngines.push(...skirmishEngines);
		else {
			const seenSlots = /* @__PURE__ */ new Set();
			for (const eng of rawEngines) {
				const slotName = eng.Slot ?? "";
				if (seenSlots.has(slotName)) continue;
				seenSlots.add(slotName);
				selectedRawEngines.push(eng);
			}
		}
		const engines = selectedRawEngines.map((eng) => {
			const slotName = eng.Slot ?? "";
			const slot = slots[slotName];
			const engineId = Number(eng.Engine?.Id ?? 0);
			const item = engineItemsById.get(String(engineId));
			return {
				slot: slotName,
				gameType: eng.GameType ?? "",
				engineId,
				name: item?.Name ?? `Engine #${engineId}`,
				nameEn: item?.NameText?.En || item?.Name || `Engine #${engineId}`,
				size: item?.Size ?? slot?.SlotSize ?? "",
				maxSpeed: Number(item?.MaxSpeed ?? 0),
				maxHealth: Number(item?.MaxHealth ?? 0),
				slotSize: slot?.SlotSize ?? "",
				positionX: Number(slot?.Position?.X ?? 0),
				damageResistance: Number(slot?.DamageResistance ?? 0)
			};
		}).sort((a, b) => a.slot.localeCompare(b.slot));
		const hullWeight = Number(base.HullWeight ?? 0);
		const massTonnes = hullWeight / 1e3;
		const lift = Number(base.Lift ?? 0);
		const drag = Number(base.Drag ?? 0);
		const angularDrag = Number(base.AngularDrag ?? 0);
		const verticalDrag = Number(base.VerticalDrag ?? 0);
		const extX = Number(base.InertialBoundsExtents?.X ?? 0);
		const extY = Number(base.InertialBoundsExtents?.Y ?? 0);
		const extZ = Number(base.InertialBoundsExtents?.Z ?? 0);
		const momentOfInertia = hullWeight * (extX * extX + extZ * extZ) / 5;
		let totalThrust = 0;
		let totalTorque = 0;
		for (const eng of engines) {
			totalThrust += eng.maxSpeed;
			totalTorque += eng.maxSpeed * Math.abs(eng.positionX);
		}
		const topSpeed = totalThrust > 0 && drag > 0 ? Math.sqrt(totalThrust / (222 * drag)) : 0;
		const acceleration = totalThrust > 0 && hullWeight > 0 ? totalThrust / hullWeight : 0;
		const turnSpeed = totalTorque > 0 && angularDrag > 0 ? Math.sqrt(totalTorque * RAD_TO_DEG / (444444 * angularDrag)) : 0;
		const turnAcceleration = totalTorque > 0 && momentOfInertia > 0 ? totalTorque / momentOfInertia * RAD_TO_DEG : 0;
		const verticalSpeed = lift > 0 && verticalDrag > 0 ? Math.sqrt(lift / (4444 * verticalDrag)) : 0;
		const verticalAcceleration = lift > 0 && hullWeight > 0 ? lift / hullWeight : 0;
		const parts = (Array.isArray(ship.Parts) ? ship.Parts : []).map((p) => ({
			id: Number(p.Id ?? 0),
			name: p.Name ?? "",
			type: p.Type ?? "",
			entityType: stripEntityPrefix(p._type ?? ""),
			maxHealth: Number(p.MaxHealth ?? 0),
			armorNum: Number(p.ArmorNum ?? 0),
			weight: Number(p.Weight ?? 0),
			drag: Number(p.Drag ?? 0),
			damageResistance: Number(p.DamageResistance ?? 0),
			disableAfterStage: Number(p.DisableAfterStage ?? 0),
			boxCount: Array.isArray(p.Boxes) ? p.Boxes.length : 0
		}));
		const riggingParts = parts.filter((p) => p.type === "RIGGING");
		const zeppelinParts = parts.filter((p) => p.type === "ZEPPELIN");
		const hullHealth = riggingParts.reduce((sum, p) => sum + p.armorNum, 0);
		const armorHealth = riggingParts.reduce((sum, p) => sum + p.maxHealth, 0);
		const balloonHealth = zeppelinParts.reduce((sum, p) => sum + p.maxHealth, 0);
		const rebuildRequired = armorHealth > 0 ? Math.floor((rebuildBaseHits + armorHealth * rebuildHitsHealthMultiplier) * hullArmorRebuildMultiplier) : 0;
		const isPlayerShip = isPlayerShipName(ship.Name);
		const gunSlots = Object.entries(slots).filter(([, slot]) => slot.SlotType === "GUN").map(([slotName, slot]) => ({
			slot: slotName,
			size: slot.SlotSize ?? "",
			facingYaw: normalizeYawDegrees(Number(slot.Orientation?.Y ?? 0)),
			positionX: Number(slot.Position?.X ?? 0),
			positionY: Number(slot.Position?.Y ?? 0),
			positionZ: Number(slot.Position?.Z ?? 0),
			damageResistance: Number(slot.DamageResistance ?? 0)
		})).sort((a, b) => compareShipGunSlots(a.slot, a.size, b.slot, b.size, slots));
		const gunSlotNameSet = new Set(gunSlots.map((gs) => gs.slot));
		const rawDefaultGuns = Array.isArray(ship.DefaultGuns) ? ship.DefaultGuns : [];
		const loadoutMap = /* @__PURE__ */ new Map();
		for (const g of rawDefaultGuns) {
			const slotName = g.Slot ?? "";
			const gunId = Number(g.Gun?.Id ?? 0);
			if (!slotName || !gunSlotNameSet.has(slotName) || gunId <= 0) continue;
			const gameType = g.GameType || "Default";
			const loadoutIndex = Number(g.LoadoutIndex ?? 0);
			const key = `${gameType}:${loadoutIndex}`;
			let entry = loadoutMap.get(key);
			if (!entry) {
				entry = {
					key,
					gameType,
					loadoutIndex,
					guns: {}
				};
				loadoutMap.set(key, entry);
			}
			entry.guns[slotName] = gunId;
		}
		const gameTypeRank = (gt) => gt === "Skirmish" ? 0 : gt === "Coop" ? 1 : 2;
		const defaultGunLoadouts = Array.from(loadoutMap.values()).filter((entry) => Object.keys(entry.guns).length > 0).sort((a, b) => {
			const rankDiff = gameTypeRank(a.gameType) - gameTypeRank(b.gameType);
			if (rankDiff !== 0) return rankDiff;
			const gtCmp = a.gameType.localeCompare(b.gameType);
			if (gtCmp !== 0) return gtCmp;
			return a.loadoutIndex - b.loadoutIndex;
		});
		let guns = [];
		if (!isPlayerShip) {
			const loadoutZeroGuns = (Array.isArray(ship.DefaultGuns) ? ship.DefaultGuns : []).filter((g) => (g.LoadoutIndex ?? 0) === 0);
			const skirmishGuns = loadoutZeroGuns.filter((g) => g.GameType === "Skirmish");
			const candidateGuns = skirmishGuns.length > 0 ? skirmishGuns : loadoutZeroGuns;
			const seenGunSlots = /* @__PURE__ */ new Set();
			const selectedRawGuns = [];
			for (const gun of candidateGuns) {
				const slotName = gun.Slot ?? "";
				if (seenGunSlots.has(slotName)) continue;
				seenGunSlots.add(slotName);
				selectedRawGuns.push(gun);
			}
			guns = selectedRawGuns.map((gun) => {
				const slotName = gun.Slot ?? "";
				const slot = slots[slotName];
				const gunId = Number(gun.Gun?.Id ?? 0);
				const item = gunItemsById.get(String(gunId));
				return {
					slot: slotName,
					gunId,
					name: item?.Name ?? `Gun #${gunId}`,
					nameEn: item?.NameText?.En || item?.Name || `Gun #${gunId}`,
					size: item?.Size ?? slot?.SlotSize ?? "",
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
					directType: item?.DefaultAmmunition?.DirectHit?.Type ?? "",
					directAmount: Number(item?.DefaultAmmunition?.DirectHit?.Amount ?? 0),
					burstType: item?.DefaultAmmunition?.BurstHit?.Type ?? "",
					burstAmount: Number(item?.DefaultAmmunition?.BurstHit?.Amount ?? 0)
				};
			}).sort((a, b) => compareShipGunSlots(a.slot, slots[a.slot]?.SlotSize ?? a.size, b.slot, slots[b.slot]?.SlotSize ?? b.size, slots));
		}
		return {
			id: Number(ship.Id),
			name: ship.Name,
			nameEn: ship.NameText?.En || "",
			descriptionEn: ship.DescriptionText?.En || "",
			difficulty: ship.Difficulty ?? "",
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
			parts
		};
	});
	ships.sort((a, b) => {
		const playerDiff = Number(b.isPlayerShip) - Number(a.isPlayerShip);
		if (playerDiff !== 0) return playerDiff;
		return a.id - b.id;
	});
	const transformMs = Math.round(performance.now() - tTransform);
	console.log(`[getShipModelsForVersion v${versionId}] ships+floats=${shipsAndFloatsMs}ms (${shipRows.length} ships), items=${itemsMs}ms (${itemRows.length} items), transform=${transformMs}ms`);
	if (shipModelsVersionCache.size >= SHIP_MODELS_CACHE_MAX) {
		const oldestKey = shipModelsVersionCache.keys().next().value;
		if (oldestKey !== void 0) shipModelsVersionCache.delete(oldestKey);
	}
	shipModelsVersionCache.set(versionId, ships);
	return ships;
}
// src/lib/server/server-config/ship-builder.ts
var STANDARD_PLAYER_SHIP_IDS = /* @__PURE__ */ new Set([
	11,
	12,
	13,
	14,
	15,
	16,
	19,
	64,
	67,
	70,
	82,
	97
]);
var NON_STANDARD_GUN_IDS = /* @__PURE__ */ new Set([
	207,
	227,
	229,
	914,
	1330,
	1358,
	1360,
	1453,
	1658
]);
var SKILL_TYPES = [
	"Helm",
	"Gun",
	"Repair",
	"SpecialPilot",
	"SpecialGunner",
	"SpecialEngineer"
];
var SKILL_TYPE_SET = new Set(SKILL_TYPES);
var SHIP_BUILDER_CACHE_MAX = 10;
var shipBuilderVersionCache = /* @__PURE__ */ new Map();
var shipBuilderInFlight = /* @__PURE__ */ new Map();
async function getShipBuilderDataForVersion(versionId, isLatestVersion = false) {
	const cached = shipBuilderVersionCache.get(versionId);
	if (cached) return cached;
	const existingInFlight = shipBuilderInFlight.get(versionId);
	if (existingInFlight) return existingInFlight;
	const promise = (async () => {
		const versionCondition = isLatestVersion ? isNull(serverConfigEntity.validToVersion) : and(lte(serverConfigEntity.validFromVersion, versionId), or(isNull(serverConfigEntity.validToVersion), gte(serverConfigEntity.validToVersion, versionId)));
		const [allShips, gunRows, classRows, skillRows] = await Promise.all([
			getShipModelsForVersion(versionId, isLatestVersion),
			db.select({ data: sql`jsonb_build_object(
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
					)` }).from(serverConfigEntity).where(and(eq(serverConfigEntity.entityType, "Item"), sql`${serverConfigEntity.data}->>'Type' = 'GUN'`, sql`${serverConfigEntity.data}->>'Size' IN ('SMALL', 'MEDIUM')`, versionCondition)),
			db.select({
				entityKey: serverConfigEntity.entityKey,
				data: sql`jsonb_build_object(
						'Class', ${serverConfigEntity.data}->'Class',
						'SkillSlots', ${serverConfigEntity.data}->'SkillSlots'
					)`
			}).from(serverConfigEntity).where(and(eq(serverConfigEntity.entityType, "AvatarClassSetting"), inArray(serverConfigEntity.entityKey, [
				"Pilot",
				"Engineer",
				"Gunner"
			]), versionCondition)),
			db.select({ data: sql`jsonb_build_object(
						'ActivationId', ${serverConfigEntity.data}->'ActivationId',
						'Name', ${serverConfigEntity.data}->'Name',
						'NameText', ${serverConfigEntity.data}->'NameText',
						'Type', ${serverConfigEntity.data}->'Type',
						'Public', ${serverConfigEntity.data}->'Public',
						'CoopOnly', ${serverConfigEntity.data}->'CoopOnly'
					)` }).from(serverConfigEntity).where(and(eq(serverConfigEntity.entityType, "SkillConfig"), versionCondition))
		]);
		const ships = allShips.filter((ship) => ship.isPlayerShip && ship.nameEn.length > 0 && STANDARD_PLAYER_SHIP_IDS.has(ship.id)).sort((a, b) => {
			const nameCmp = a.nameEn.localeCompare(b.nameEn);
			if (nameCmp !== 0) return nameCmp;
			return a.id - b.id;
		});
		const guns = gunRows.map((row) => row.data).filter((item) => {
			const id = Number(item.Id);
			const nameEn = item.NameText?.En ?? "";
			return Boolean(nameEn) && !NON_STANDARD_GUN_IDS.has(id);
		}).map((item) => ({
			id: Number(item.Id),
			name: item.Name ?? `Gun #${item.Id}`,
			nameEn: item.NameText?.En ?? item.Name ?? `Gun #${item.Id}`,
			size: item.Size ?? "",
			range: Number(item.Range ?? 0),
			minYaw: Number(item.MinYawDegrees ?? 0),
			maxYaw: Number(item.MaxYawDegrees ?? 0),
			minPitch: Number(item.MinPitchDegrees ?? 0),
			maxPitch: Number(item.MaxPitchDegrees ?? 0),
			maxHealth: Number(item.MaxHealth ?? 0),
			clipSize: Number(item.MaxAmmunition ?? 0),
			cooldownTime: Number(item.CooldownTime ?? 0),
			reloadTime: Number(item.ReloadTime ?? 0),
			directType: normalizeDamageType(item.DefaultAmmunition?.DirectHit?.Type) ?? "",
			directAmount: Number(item.DefaultAmmunition?.DirectHit?.Amount ?? 0),
			burstType: normalizeDamageType(item.DefaultAmmunition?.BurstHit?.Type) ?? "",
			burstAmount: Number(item.DefaultAmmunition?.BurstHit?.Amount ?? 0),
			coopOnly: item.GameType === "Coop"
		})).sort((a, b) => {
			if (a.size !== b.size) return a.size.localeCompare(b.size);
			return a.nameEn.localeCompare(b.nameEn);
		});
		const classSkillSlots = {
			Pilot: [...DEFAULT_CLASS_SKILL_SLOTS.Pilot],
			Engineer: [...DEFAULT_CLASS_SKILL_SLOTS.Engineer],
			Gunner: [...DEFAULT_CLASS_SKILL_SLOTS.Gunner]
		};
		for (const row of classRows) {
			const cls = row.data.Class ?? row.entityKey;
			if ((cls === "Pilot" || cls === "Engineer" || cls === "Gunner") && Array.isArray(row.data.SkillSlots) && row.data.SkillSlots.length > 0) classSkillSlots[cls] = sortSkillSlots(row.data.SkillSlots.filter((s) => typeof s === "string"));
		}
		const skillsByType = {};
		for (const type of SKILL_TYPES) skillsByType[type] = [];
		for (const row of skillRows) {
			const s = row.data;
			if (!s.Public || !s.Name || s.Name.startsWith("ai") || s.Name.startsWith("coop")) continue;
			if (!SKILL_TYPE_SET.has(s.Type)) continue;
			skillsByType[s.Type].push({
				id: Number(s.ActivationId),
				name: s.Name,
				nameEn: s.NameText?.En || s.Name,
				type: s.Type,
				coopOnly: Boolean(s.CoopOnly)
			});
		}
		for (const list of Object.values(skillsByType)) list.sort((a, b) => a.nameEn.localeCompare(b.nameEn));
		const result = {
			ships,
			guns,
			classSkillSlots,
			skillsByType
		};
		if (shipBuilderVersionCache.size >= SHIP_BUILDER_CACHE_MAX) {
			const oldestKey = shipBuilderVersionCache.keys().next().value;
			if (oldestKey !== void 0) shipBuilderVersionCache.delete(oldestKey);
		}
		shipBuilderVersionCache.set(versionId, result);
		return result;
	})().finally(() => {
		shipBuilderInFlight.delete(versionId);
	});
	shipBuilderInFlight.set(versionId, promise);
	return promise;
}
// src/lib/server/server-config/compare.ts
var ENTITY_ID_BATCH_SIZE = 1e3;
async function fetchEntityIdBatches(ids, queryBatch) {
	if (ids.length === 0) return [];
	const batches = [];
	for (let i = 0; i < ids.length; i += ENTITY_ID_BATCH_SIZE) batches.push(ids.slice(i, i + ENTITY_ID_BATCH_SIZE));
	return (await Promise.all(batches.map(queryBatch))).flat();
}
async function compareServerConfigVersionsPage(options) {
	const { fromVersionId, toVersionId, entityType, changeType = "all", search, offset, limit } = options;
	const includeSummary = options.includeSummary ?? true;
	if (fromVersionId === toVersionId) return {
		diffs: [],
		totalFilteredCount: 0,
		totalDiffCount: 0,
		...includeSummary ? { summary: {} } : {}
	};
	const low = Math.min(fromVersionId, toVersionId);
	const high = Math.max(fromVersionId, toVersionId);
	const isReversed = fromVersionId > toVersionId;
	const filterInSql = !includeSummary && Boolean(entityType);
	const whereClause = filterInSql ? and(gt(serverConfigChange.versionId, low), lte(serverConfigChange.versionId, high), eq(serverConfigChange.entityType, entityType)) : and(gt(serverConfigChange.versionId, low), lte(serverConfigChange.versionId, high));
	const changeRows = await db.select({
		versionId: serverConfigChange.versionId,
		entityType: serverConfigChange.entityType,
		entityKey: serverConfigChange.entityKey,
		oldEntityId: serverConfigChange.oldEntityId,
		newEntityId: serverConfigChange.newEntityId
	}).from(serverConfigChange).where(whereClause).orderBy(asc(serverConfigChange.versionId));
	if (changeRows.length === 0) return {
		diffs: [],
		totalFilteredCount: 0,
		totalDiffCount: 0,
		...includeSummary ? { summary: {} } : {}
	};
	const foldedByComposite = /* @__PURE__ */ new Map();
	for (const row of changeRows) {
		const composite = `${row.entityType}\0${row.entityKey}`;
		const existing = foldedByComposite.get(composite);
		if (!existing) foldedByComposite.set(composite, {
			entityType: row.entityType,
			entityKey: row.entityKey,
			firstOldEntityId: row.oldEntityId,
			lastNewEntityId: row.newEntityId,
			changeCount: 1
		});
		else {
			existing.lastNewEntityId = row.newEntityId;
			existing.changeCount++;
		}
	}
	const preHashCandidates = [];
	const hashCheckEntityIds = /* @__PURE__ */ new Set();
	for (const entry of foldedByComposite.values()) {
		const fromEntityId = isReversed ? entry.lastNewEntityId : entry.firstOldEntityId;
		const toEntityId = isReversed ? entry.firstOldEntityId : entry.lastNewEntityId;
		if (fromEntityId === null && toEntityId === null || fromEntityId === toEntityId) continue;
		let resolvedChangeType;
		if (fromEntityId === null) resolvedChangeType = "added";
		else if (toEntityId === null) resolvedChangeType = "removed";
		else {
			resolvedChangeType = "modified";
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
			changeType: resolvedChangeType
		});
	}
	const hashById = /* @__PURE__ */ new Map();
	if (hashCheckEntityIds.size > 0) {
		const hashRows = await fetchEntityIdBatches(Array.from(hashCheckEntityIds), (batch) => db.select({
			id: serverConfigEntity.id,
			dataHash: serverConfigEntity.dataHash
		}).from(serverConfigEntity).where(inArray(serverConfigEntity.id, batch)));
		for (const row of hashRows) hashById.set(row.id, row.dataHash);
	}
	const netCandidates = [];
	for (const candidate of preHashCandidates) {
		if (candidate.changeType === "modified" && candidate.changeCount > 1 && candidate.fromEntityId !== null && candidate.toEntityId !== null && hashById.get(candidate.fromEntityId) === hashById.get(candidate.toEntityId)) continue;
		netCandidates.push(candidate);
	}
	const totalDiffCount = netCandidates.length;
	let summary;
	if (includeSummary) {
		summary = {};
		for (const candidate of netCandidates) {
			let counts = summary[candidate.entityType];
			if (!counts) {
				counts = {
					added: 0,
					modified: 0,
					removed: 0
				};
				summary[candidate.entityType] = counts;
			}
			counts[candidate.changeType]++;
		}
	}
	let filtered = netCandidates;
	if (entityType && !filterInSql) filtered = filtered.filter((c) => c.entityType === entityType);
	if (changeType && changeType !== "all") filtered = filtered.filter((c) => c.changeType === changeType);
	const displayNameExpr = sql`COALESCE(NULLIF(${serverConfigEntity.data}->'NameText'->>'En', ''), NULLIF(${serverConfigEntity.data}->>'Name', ''))`;
	const displayNameById = /* @__PURE__ */ new Map();
	const q = search?.trim().toLowerCase() ?? "";
	if (q.length > 0 && filtered.length > 0) {
		const directMatches = [];
		const needNameCheck = [];
		const nameCheckIds = /* @__PURE__ */ new Set();
		for (const candidate of filtered) if (candidate.entityType.toLowerCase().includes(q) || candidate.entityKey.toLowerCase().includes(q)) directMatches.push(candidate);
		else {
			needNameCheck.push(candidate);
			const targetId = candidate.toEntityId ?? candidate.fromEntityId;
			if (targetId !== null) nameCheckIds.add(targetId);
		}
		if (nameCheckIds.size > 0) {
			const nameRows = await fetchEntityIdBatches(Array.from(nameCheckIds), (batch) => db.select({
				id: serverConfigEntity.id,
				displayName: displayNameExpr
			}).from(serverConfigEntity).where(inArray(serverConfigEntity.id, batch)));
			for (const row of nameRows) displayNameById.set(row.id, row.displayName ?? null);
			for (const candidate of needNameCheck) {
				const targetId = candidate.toEntityId ?? candidate.fromEntityId;
				const displayName = targetId !== null ? displayNameById.get(targetId) : null;
				if (displayName && displayName.toLowerCase().includes(q)) directMatches.push(candidate);
			}
		}
		filtered = directMatches;
	}
	filtered.sort((a, b) => {
		if (a.entityType !== b.entityType) return a.entityType < b.entityType ? -1 : 1;
		if (a.entityKey !== b.entityKey) return a.entityKey < b.entityKey ? -1 : 1;
		return 0;
	});
	const totalFilteredCount = filtered.length;
	const safeOffset = Math.max(0, Math.floor(offset ?? 0));
	const pageSlice = limit !== void 0 && limit > 0 ? filtered.slice(safeOffset, safeOffset + Math.floor(limit)) : filtered.slice(safeOffset);
	if (pageSlice.length === 0) return {
		diffs: [],
		totalFilteredCount,
		totalDiffCount,
		...includeSummary ? { summary } : {}
	};
	const modifiedEntityIds = /* @__PURE__ */ new Set();
	const displayNameIds = /* @__PURE__ */ new Set();
	for (const candidate of pageSlice) if (candidate.changeType === "modified") {
		if (candidate.fromEntityId !== null) modifiedEntityIds.add(candidate.fromEntityId);
		if (candidate.toEntityId !== null) modifiedEntityIds.add(candidate.toEntityId);
	} else {
		const targetId = candidate.toEntityId ?? candidate.fromEntityId;
		if (targetId !== null && !displayNameById.has(targetId)) displayNameIds.add(targetId);
	}
	for (const id of modifiedEntityIds) displayNameIds.delete(id);
	const dataById = /* @__PURE__ */ new Map();
	await Promise.all([(async () => {
		if (modifiedEntityIds.size === 0) return;
		const rows = await fetchEntityIdBatches(Array.from(modifiedEntityIds), (batch) => db.select({
			id: serverConfigEntity.id,
			data: serverConfigEntity.data
		}).from(serverConfigEntity).where(inArray(serverConfigEntity.id, batch)));
		for (const row of rows) dataById.set(row.id, row.data);
	})(), (async () => {
		if (displayNameIds.size === 0) return;
		const rows = await fetchEntityIdBatches(Array.from(displayNameIds), (batch) => db.select({
			id: serverConfigEntity.id,
			displayName: displayNameExpr
		}).from(serverConfigEntity).where(inArray(serverConfigEntity.id, batch)));
		for (const row of rows) displayNameById.set(row.id, row.displayName ?? null);
	})()]);
	return {
		diffs: pageSlice.map((candidate) => {
			if (candidate.changeType === "modified") {
				const fromData = candidate.fromEntityId !== null ? dataById.get(candidate.fromEntityId) ?? null : null;
				const toData = candidate.toEntityId !== null ? dataById.get(candidate.toEntityId) ?? null : null;
				return {
					entityType: candidate.entityType,
					entityKey: candidate.entityKey,
					changeType: "modified",
					displayName: extractDisplayName(toData),
					fieldDiffs: fromData && toData ? computeFieldDiffs(fromData, toData) : []
				};
			}
			const targetId = candidate.toEntityId ?? candidate.fromEntityId;
			const displayName = targetId !== null ? displayNameById.has(targetId) ? displayNameById.get(targetId) ?? null : extractDisplayName(dataById.get(targetId) ?? null) : null;
			return {
				entityType: candidate.entityType,
				entityKey: candidate.entityKey,
				changeType: candidate.changeType,
				displayName,
				fieldDiffs: []
			};
		}),
		totalFilteredCount,
		totalDiffCount,
		...includeSummary ? { summary } : {}
	};
}
async function getVersionEntityCounts(versionId) {
	const [row] = await db.select({ entityCounts: serverConfigVersion.entityCounts }).from(serverConfigVersion).where(eq(serverConfigVersion.id, versionId)).limit(1);
	return row?.entityCounts ?? {};
}
async function listEntitySummariesForVersion(entityType, versionId) {
	return (await db.select({
		entityKey: serverConfigEntity.entityKey,
		validFromVersion: serverConfigEntity.validFromVersion,
		displayName: sql`COALESCE(
				NULLIF(${serverConfigEntity.data}->'NameText'->>'En', ''),
				NULLIF(${serverConfigEntity.data}->>'Name', ''),
				NULLIF(${serverConfigEntity.data}->>'Key', ''),
				NULLIF(${serverConfigEntity.data}->>'Class', ''),
				''
			)`,
		displayValue: sql`COALESCE(${serverConfigEntity.data}->>'Value', '')`
	}).from(serverConfigEntity).where(and(eq(serverConfigEntity.entityType, entityType), lte(serverConfigEntity.validFromVersion, versionId), or(isNull(serverConfigEntity.validToVersion), gte(serverConfigEntity.validToVersion, versionId))))).sort((a, b) => a.entityKey.localeCompare(b.entityKey, void 0, { numeric: true }));
}
async function getEntityDetailWithHistory(entityType, entityKey, versionId) {
	const [rows, visibleVersionRows] = await Promise.all([db.select({
		id: serverConfigEntity.id,
		validFromVersion: serverConfigEntity.validFromVersion,
		validToVersion: serverConfigEntity.validToVersion,
		data: serverConfigEntity.data,
		dataHash: serverConfigEntity.dataHash
	}).from(serverConfigEntity).where(and(eq(serverConfigEntity.entityType, entityType), eq(serverConfigEntity.entityKey, entityKey))).orderBy(asc(serverConfigEntity.validFromVersion)), db.select({ id: serverConfigVersion.id }).from(serverConfigVersion).where(eq(serverConfigVersion.isHidden, false))]);
	const visibleVersionIds = visibleVersionRows.map((v) => v.id);
	const visibleRows = visibleVersionIds.length > 0 ? rows.filter((row) => visibleVersionIds.some((vId) => row.validFromVersion <= vId && (row.validToVersion === null || row.validToVersion >= vId))) : rows;
	const revisions = visibleRows.map((row, idx) => {
		const data = row.data;
		const prevData = idx > 0 ? visibleRows[idx - 1].data : null;
		return {
			id: row.id,
			validFromVersion: row.validFromVersion,
			validToVersion: row.validToVersion,
			data,
			dataHash: row.dataHash,
			fieldDiffsFromPrevious: prevData ? computeFieldDiffs(prevData, data) : []
		};
	}).reverse();
	return {
		activeRevision: revisions.find((rev) => rev.validFromVersion <= versionId && (rev.validToVersion === null || rev.validToVersion >= versionId)) ?? null,
		revisions
	};
}
export { getShipBuilderDataForVersion as a, ingestServerConfig as c, sha256Hex as d, listEntitySummariesForVersion as i, ConfigValidationError as l, getEntityDetailWithHistory as n, getShipModelsForVersion as o, getVersionEntityCounts as r, checkServerConfigHash as s, compareServerConfigVersionsPage as t, REQUIRED_ENTITY_TYPES as u };

//# sourceMappingURL=server-config.js.map