import { describe, expect, it } from 'vitest';
import {
	canonicalStringify,
	ConfigValidationError,
	ENTITY_PREFIX,
	getEntityKeyField,
	normalizeCanonicalNumber,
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

	it('normalizes floating-point serialization noise while preserving integers and real float32 changes', () => {
		expect(normalizeCanonicalNumber(2.43164992332458)).toBe(2.43164992332);
		expect(normalizeCanonicalNumber(2.43164992332459)).toBe(2.43164992332);
		expect(normalizeCanonicalNumber(-2.43164992332458)).toBe(-2.43164992332);
		expect(normalizeCanonicalNumber(-0)).toBe(0);
		expect(normalizeCanonicalNumber(1.0000000000000002)).toBe(1);
		expect(normalizeCanonicalNumber(9007199254740991)).toBe(9007199254740991);

		const a = canonicalStringify({ X: 2.43164992332458, Id: 9007199254740991, Zero: -0 });
		const b = canonicalStringify({ X: 2.43164992332459, Id: 9007199254740991, Zero: 0 });
		expect(a).toBe(b);
		expect(sha256Hex(a)).toBe(sha256Hex(b));

		// Adjacent 32-bit float values (~1e-7 apart) must still hash differently
		const nextFloat32 = canonicalStringify({ X: 2.431650161743164, Id: 9007199254740991, Zero: 0 });
		expect(nextFloat32).not.toBe(a);
	});
});

describe('normalizeConfigPayload', () => {
	it('produces identical hashes for equivalent float32 payloads formatted differently at 15 digits', () => {
		const payloadA = buildMinimalValidPayload();
		const payloadB = buildMinimalValidPayload();
		payloadA[`${ENTITY_PREFIX}ShipModel`] = [{ Id: 19, Offset: { X: 2.43164992332458 } }];
		payloadB[`${ENTITY_PREFIX}ShipModel`] = [{ Id: 19, Offset: { X: 2.43164992332459 } }];

		const resultA = normalizeConfigPayload(payloadA);
		const resultB = normalizeConfigPayload(payloadB);
		expect(resultA.contentHash).toBe(resultB.contentHash);
		expect(resultA.entities.find((e) => e.entityType === 'ShipModel')?.dataHash).toBe(
			resultB.entities.find((e) => e.entityType === 'ShipModel')?.dataHash,
		);
	});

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
