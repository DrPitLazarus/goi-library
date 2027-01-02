import { normalizeCanonicalNumber } from './normalize.ts';

export interface FieldDiff {
	path: string;
	oldValue: unknown;
	newValue: unknown;
}

export type DiffChangeType = 'added' | 'modified' | 'removed';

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
	if (typeof a === 'number' && typeof b === 'number') {
		return Object.is(normalizeCanonicalNumber(a), normalizeCanonicalNumber(b));
	}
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

export function extractDisplayName(obj: Record<string, unknown> | null): string | null {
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
