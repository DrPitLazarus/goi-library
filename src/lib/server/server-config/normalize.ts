import { createHash } from 'node:crypto';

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

const CANONICAL_FLOAT_PRECISION = 12;

export function normalizeCanonicalNumber(value: number): number {
	if (!Number.isFinite(value)) return value;
	if (value === 0) return 0;
	if (Number.isInteger(value)) return value;
	return Number(value.toPrecision(CANONICAL_FLOAT_PRECISION));
}

export function canonicalStringify(value: unknown): string {
	if (typeof value === 'number') {
		return JSON.stringify(normalizeCanonicalNumber(value));
	}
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
			throw new ConfigValidationError(`Missing or empty required entity type "${requiredType}".`);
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
				throw new ConfigValidationError(`Entity "${entityType}[${i}]" must be a JSON object.`);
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
