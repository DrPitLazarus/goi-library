import { describe, expect, it } from 'vitest';
import {
	canonicalStringify,
	ConfigValidationError,
	ENTITY_PREFIX,
	getEntityKeyField,
	normalizeConfigPayload,
	REQUIRED_ENTITY_TYPES,
	sha256Hex,
	stripEntityPrefix,
} from './normalize.ts';

function buildMinimalValidPayload(): Record<string, unknown[]> {
	const payload: Record<string, unknown[]> = {};
	for (const entityType of REQUIRED_ENTITY_TYPES) {
		const keyField = getEntityKeyField(entityType);
		payload[`${ENTITY_PREFIX}${entityType}`] = [{ [keyField]: `${entityType}_1`, Value: 1 }];
	}
	return payload;
}

describe('stripEntityPrefix', () => {
	it('strips the Muse.Goi2.Entity. prefix when present', () => {
		expect(stripEntityPrefix(`${ENTITY_PREFIX}Item`)).toBe('Item');
		expect(stripEntityPrefix('FloatConstant')).toBe('FloatConstant');
	});
});

describe('getEntityKeyField', () => {
	it('returns special key fields and defaults to Id', () => {
		expect(getEntityKeyField('FloatConstant')).toBe('Key');
		expect(getEntityKeyField('SkillConfig')).toBe('ActivationId');
		expect(getEntityKeyField('ClanLevel')).toBe('Level');
		expect(getEntityKeyField('Item')).toBe('Id');
	});
});

describe('canonicalStringify and sha256Hex', () => {
	it('produces identical output regardless of object key order and omits undefined', () => {
		const a = canonicalStringify({ b: 2, a: 1, c: undefined });
		const b = canonicalStringify({ a: 1, b: 2 });
		expect(a).toBe('{"a":1,"b":2}');
		expect(a).toBe(b);
		expect(sha256Hex(a)).toBe(sha256Hex(b));
		expect(sha256Hex('abc')).toBe(
			'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
		);
	});
});

describe('normalizeConfigPayload', () => {
	it('normalizes valid payloads and ignores BadWord entries', () => {
		const payload = buildMinimalValidPayload();
		payload[`${ENTITY_PREFIX}BadWord`] = [{ Id: 1, Word: 'ignored' }];

		const result = normalizeConfigPayload(payload);
		expect(result.entityCounts.BadWord).toBeUndefined();
		expect(result.entities).toHaveLength(REQUIRED_ENTITY_TYPES.length);
		expect(result.contentHash).toMatch(/^[a-f0-9]{64}$/);
	});

	it('throws ConfigValidationError when a required entity type is missing', () => {
		const payload = buildMinimalValidPayload();
		delete payload[`${ENTITY_PREFIX}Item`];

		expect(() => normalizeConfigPayload(payload)).toThrow(ConfigValidationError);
	});

	it('throws ConfigValidationError on duplicate keys within an entity type', () => {
		const payload = buildMinimalValidPayload();
		payload[`${ENTITY_PREFIX}Item`] = [{ Id: 1 }, { Id: 1 }];

		expect(() => normalizeConfigPayload(payload)).toThrow(ConfigValidationError);
	});
});
