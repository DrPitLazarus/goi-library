import { createHash, randomBytes } from 'node:crypto';

export const SHORT_CODE_LENGTH = 7;
export const SHORT_CODE_REGEX = /^[A-Za-z0-9]{4,12}$/;
export const MAX_ENCODED_BUILD_LENGTH = 2048;

const BASE62_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const RATE_LIMIT_MAX_NEW_LINKS = 20;
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;

const rateLimitBuckets = new Map<string, number[]>();

export function computeShipBuildContentHash(encoded: string, versionId: number | null): string {
	return createHash('sha256')
		.update(`${versionId ?? 'latest'}:${encoded}`)
		.digest('hex');
}

export function isValidShortCode(code: string | null | undefined): code is string {
	return typeof code === 'string' && SHORT_CODE_REGEX.test(code);
}

export function generateShortCode(length = SHORT_CODE_LENGTH): string {
	let result = '';
	const maxValidByte = 248; // 62 * 4 — avoids modulo bias
	while (result.length < length) {
		const bytes = randomBytes(length * 2);
		for (let i = 0; i < bytes.length && result.length < length; i++) {
			const b = bytes[i];
			if (b < maxValidByte) {
				result += BASE62_ALPHABET[b % 62];
			}
		}
	}
	return result;
}

export function checkShareRateLimit(
	ip: string,
	nowMs = Date.now(),
): { allowed: boolean; retryAfterSeconds: number } {
	const cutoff = nowMs - RATE_LIMIT_WINDOW_MS;

	if (rateLimitBuckets.size > 500) {
		for (const [key, timestamps] of rateLimitBuckets) {
			const fresh = timestamps.filter((t) => t > cutoff);
			if (fresh.length === 0) {
				rateLimitBuckets.delete(key);
			} else {
				rateLimitBuckets.set(key, fresh);
			}
		}
	}

	const key = ip || 'unknown';
	const existing = (rateLimitBuckets.get(key) ?? []).filter((t) => t > cutoff);
	if (existing.length >= RATE_LIMIT_MAX_NEW_LINKS) {
		const oldest = existing[0];
		const retryAfterSeconds = Math.max(
			1,
			Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - nowMs) / 1000),
		);
		rateLimitBuckets.set(key, existing);
		return { allowed: false, retryAfterSeconds };
	}

	existing.push(nowMs);
	rateLimitBuckets.set(key, existing);
	return { allowed: true, retryAfterSeconds: 0 };
}

export function resetShareRateLimitForTests() {
	rateLimitBuckets.clear();
}
