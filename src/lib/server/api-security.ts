import { timingSafeEqual } from 'node:crypto';
import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import { json } from '@sveltejs/kit';

export const INGEST_LOCK_IDS = {
	FACTION_LEADERS: 739182466,
	TERRITORY_STATES: 739182467,
	TERRITORY_CONFLICTS: 739182468,
	WORLD_MAP_DATA: 739182469,
	CACHED_REPOSITORY: 739182470,
} as const;

let warnedMissingApiKey = false;
const writeTimestampsByIp = new Map<string, number[]>();

/**
 * Verifies the configured DataKit ingestion API key via Bearer or X-Api-Key header.
 * Logs a one-time warning in production if DATAKIT_API_KEY is not configured yet.
 */
export function requireIngestAuth(request: Request): Response | null {
	const expectedKey = env.DATAKIT_API_KEY?.trim() ?? '';
	if (!expectedKey) {
		if (!dev && !warnedMissingApiKey) {
			warnedMissingApiKey = true;
			console.warn(
				'[security] DATAKIT_API_KEY is not set; write API endpoints are currently unauthenticated.',
			);
		}
		return null;
	}

	const authHeader = request.headers.get('authorization');
	const bearerToken =
		authHeader && /^Bearer\s+(.+)$/i.test(authHeader)
			? authHeader.replace(/^Bearer\s+/i, '').trim()
			: null;
	const headerKey = request.headers.get('x-api-key')?.trim() ?? null;
	const providedKey = bearerToken || headerKey;

	if (!providedKey) {
		return json({ success: false, message: 'Unauthorized.' }, { status: 401 });
	}

	const expectedBuf = Buffer.from(expectedKey, 'utf8');
	const providedBuf = Buffer.from(providedKey, 'utf8');
	if (expectedBuf.length !== providedBuf.length || !timingSafeEqual(expectedBuf, providedBuf)) {
		return json({ success: false, message: 'Unauthorized.' }, { status: 401 });
	}

	return null;
}

/**
 * Simple in-memory sliding-window rate limiter for mutating API requests.
 */
export function checkWriteRateLimit(
	ip: string,
	limit = 60,
	windowMs = 60_000,
): Response | null {
	if (dev) return null;

	const now = Date.now();
	const cutoff = now - windowMs;

	if (writeTimestampsByIp.size > 1000) {
		for (const [key, timestamps] of writeTimestampsByIp) {
			const recent = timestamps.filter((ts) => ts > cutoff);
			if (recent.length === 0) {
				writeTimestampsByIp.delete(key);
			} else {
				writeTimestampsByIp.set(key, recent);
			}
		}
	}

	const existing = writeTimestampsByIp.get(ip) ?? [];
	const recent = existing.filter((ts) => ts > cutoff);

	if (recent.length >= limit) {
		writeTimestampsByIp.set(ip, recent);
		return json(
			{ success: false, message: 'Too many requests.' },
			{
				status: 429,
				headers: {
					'Retry-After': String(Math.ceil(windowMs / 1000)),
				},
			},
		);
	}

	recent.push(now);
	writeTimestampsByIp.set(ip, recent);
	return null;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
	return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function isFiniteNumber(value: unknown): value is number {
	return typeof value === 'number' && Number.isFinite(value);
}

export function isSafeInt(value: unknown): value is number {
	return typeof value === 'number' && Number.isSafeInteger(value);
}

export function isNonEmptyString(value: unknown): value is string {
	return typeof value === 'string' && value.length > 0;
}

export function parseOptionalInt(value: unknown): number | null {
	if (value === null || value === undefined || value === '') return null;
	if (typeof value === 'boolean') return null;
	const parsed = Number(value);
	return Number.isSafeInteger(parsed) ? parsed : null;
}

export function parseValidDate(value: unknown): Date | null {
	if (value instanceof Date) {
		return Number.isNaN(value.getTime()) ? null : value;
	}
	if (typeof value !== 'string' && typeof value !== 'number') return null;
	if (typeof value === 'string' && value.trim() === '') return null;
	const parsed = new Date(value);
	return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function parsePositiveIntParam(
	raw: string | null | undefined,
	fallback?: number,
): number | null {
	if (raw === null || raw === undefined || raw === '') {
		return fallback ?? null;
	}
	if (!/^[1-9]\d*$/.test(raw)) {
		return fallback ?? null;
	}
	const parsed = Number(raw);
	return Number.isSafeInteger(parsed) ? parsed : (fallback ?? null);
}

export async function parseJsonBody(
	request: Request,
): Promise<{ ok: true; data: unknown } | { ok: false; response: Response }> {
	try {
		const data: unknown = await request.json();
		return { ok: true, data };
	} catch {
		return {
			ok: false,
			response: json({ success: false, message: 'Invalid JSON body.' }, { status: 400 }),
		};
	}
}
