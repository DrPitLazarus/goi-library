import { beforeEach, describe, expect, it } from 'vitest';
import {
	checkShareRateLimit,
	computeShipBuildContentHash,
	generateShortCode,
	isValidShortCode,
	resetShareRateLimitForTests,
	SHORT_CODE_LENGTH,
} from './ship-build-link-utils.ts';

describe('ship-build-link-utils', () => {
	beforeEach(() => {
		resetShareRateLimitForTests();
	});

	it('generates alphanumeric short codes of expected length', () => {
		const code = generateShortCode();
		expect(code).toHaveLength(SHORT_CODE_LENGTH);
		expect(isValidShortCode(code)).toBe(true);
		expect(generateShortCode(10)).toHaveLength(10);
	});

	it('validates short codes strictly', () => {
		expect(isValidShortCode('ab12')).toBe(true);
		expect(isValidShortCode('x7K9mQp')).toBe(true);
		expect(isValidShortCode('abc')).toBe(false);
		expect(isValidShortCode('a'.repeat(13))).toBe(false);
		expect(isValidShortCode('abc-123')).toBe(false);
		expect(isValidShortCode('../etc')).toBe(false);
		expect(isValidShortCode(null)).toBe(false);
	});

	it('hashes encoded build and version id deterministically', () => {
		const hLatest = computeShipBuildContentHash('eyJzIjoxMX0', null);
		const hV5 = computeShipBuildContentHash('eyJzIjoxMX0', 5);
		expect(hLatest).toMatch(/^[a-f0-9]{64}$/);
		expect(hLatest).toBe(computeShipBuildContentHash('eyJzIjoxMX0', null));
		expect(hLatest).not.toBe(hV5);
	});

	it('enforces per-IP hourly rate limits and resets after the window expires', () => {
		const t0 = 1_000_000;
		for (let i = 0; i < 20; i++) {
			expect(checkShareRateLimit('1.2.3.4', t0 + i * 1000).allowed).toBe(true);
		}
		const blocked = checkShareRateLimit('1.2.3.4', t0 + 25_000);
		expect(blocked.allowed).toBe(false);
		expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

		// Different IP is unaffected
		expect(checkShareRateLimit('5.6.7.8', t0 + 25_000).allowed).toBe(true);

		// Allowed again after 1 hour
		expect(checkShareRateLimit('1.2.3.4', t0 + 60 * 60 * 1000 + 1000).allowed).toBe(true);
	});
});
